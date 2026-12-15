import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, open, rm, stat, type FileHandle } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";
import { pipeline } from "node:stream/promises";

import { AutoMovieCoreSha256DigestPattern } from "@automovie/core";

import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { acceptableHumanSkinArchiveSize } from "./acceptableHumanSkinArchiveSize";
import type { IHumanSkinCachePlugin } from "./IHumanSkinCachePlugin";
import type { IHumanSkinCachePluginOptions } from "./IHumanSkinCachePluginOptions";
import type { IHumanSkinCacheServer } from "./IHumanSkinCacheServer";
import type { IHumanSkinPrepareOutcome } from "./IHumanSkinPrepareOutcome";
import type { IHumanSkinPrepareRunner } from "./IHumanSkinPrepareRunner";
import { loadProductionEsbuild } from "./loadProductionEsbuild";
import { publishHumanSkinArchive } from "./publishHumanSkinArchive";
import { resolveHumanSkinArchive } from "./resolveHumanSkinArchive";
import { runHumanSkinPreparation } from "./runHumanSkinPreparation";

/**
 * Install the same loopback archive store for both Vite page hosts.
 *
 * GET and PUT serve and accept browser-prepared archives exactly as before.
 * POST `/prepare` moves cold preparation out of Chromium: the entry module is
 * bundled and executed in a Node child, its archive staged, verified against
 * the requested identity and published before the response. Any failure —
 * no usable entry, a crashed or timed-out child, a mismatched identity — is
 * a failure response, never a stored or partial archive, so the browser
 * falls back to its in-page preparation. Reuse across pages comes from the
 * host's memory store and from the disk store they share.
 */
export function createHumanSkinCachePlugin(
  root: string,
  port: number,
  options?: IHumanSkinCachePluginOptions,
): IHumanSkinCachePlugin {
  const host: string = `127.0.0.1:${port}`;
  const skinArchives = options?.skinArchives;
  const modulePath: string | undefined = options?.modulePath;
  const bundleCache: Map<string, string> | undefined =
    options?.reuseBundles === true ? new Map<string, string>() : undefined;
  const timeoutMs: number =
    options?.prepareTimeoutMs ?? PREPARE_TIMEOUT_MS;
  const prepareRunner: IHumanSkinPrepareRunner =
    options?.prepare ??
    (async (request) => {
      let esbuild: typeof import("esbuild");
      try {
        esbuild = loadProductionEsbuild(root);
      } catch (error) {
        return {
          success: false,
          type: "build",
          message: messageOf(error),
        };
      }
      return runHumanSkinPreparation({
        root,
        entry: request.entry,
        spec: request.spec,
        output: request.output,
        esbuild,
        timeoutMs,
        ...(bundleCache === undefined ? {} : { bundleCache }),
      });
    });
  // One preparation per server at a time: a cold spike needs the machine's
  // memory, and parallel spikes would multiply the peak. Identical keys in
  // flight share one run, except a corrupt-recovery replacement never coalesces
  // onto an earlier non-replacing request that may short-circuit on disk.
  interface IInFlightPrepare {
    readonly promise: Promise<IHumanSkinPrepareOutcome>;
    readonly replace: boolean;
  }
  let queue: Promise<void> = Promise.resolve();
  const preparing: Map<string, IInFlightPrepare> = new Map();

  function configure(server: IHumanSkinCacheServer): void {
    server.middlewares.use(
      "/__automovie/human-skin/prepare",
      (req: IncomingMessage, res: ServerResponse): void => {
        res.setHeader("Cache-Control", "no-store");
        servePrepare(req, res).catch((error: unknown): void => {
          if (res.headersSent) res.destroy();
          else {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: messageOf(error) }));
          }
        });
      },
    );
    server.middlewares.use(
      "/__automovie/human-skin",
      (req: IncomingMessage, res: ServerResponse): void => {
        res.setHeader("Cache-Control", "no-store");
        serve(req, res).catch((error: unknown): void => {
          if (res.headersSent) res.destroy();
          else {
            res.statusCode =
              req.method === "GET" &&
              (error as NodeJS.ErrnoException).code === "ENOENT"
                ? 204
                : 500;
            res.end();
          }
        });
      },
    );
  }

  async function serve(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const match: RegExpExecArray | null =
      /^\/(v[1-9]\d{0,8})\/([0-9a-f]{64})$/u.exec(req.url ?? "");
    if (
      match === null ||
      req.headers.host !== host ||
      req.headers["sec-fetch-site"] !== "same-origin" ||
      (req.method === "PUT" && req.headers.origin !== `http://${host}`)
    ) {
      res.statusCode = 403;
      res.end();
      return;
    }
    const { folder, file } = resolveHumanSkinArchive(root, match[1]!, match[2]!);
    if (req.method === "GET") {
      const key: string = `${match[1]}/${match[2]}`;
      const held: Uint8Array | undefined = skinArchives?.read(key);
      if (held !== undefined) {
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("Content-Length", held.byteLength);
        res.end(held);
        return;
      }
      // Measure and stream the same file even if another page replaces it.
      const entry: FileHandle = await open(file, "r");
      try {
        const size: number = (await entry.stat()).size;
        if (!acceptableHumanSkinArchiveSize(size)) {
          res.statusCode = 204;
          res.setHeader("X-AutoMovie-Skin-Refusal", "size");
          res.end();
          return;
        }
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("Content-Length", size);
        if (skinArchives === undefined) await pipeline(entry.createReadStream(), res);
        else {
          // Fill the host's memory once; later pages read no disk.
          const bytes: Buffer = await entry.readFile();
          skinArchives.write(key, bytes);
          res.end(bytes);
        }
      } finally {
        await entry.close();
      }
      return;
    }
    if (req.method !== "PUT") {
      res.statusCode = 405;
      res.end();
      return;
    }
    const length: number = Number(req.headers["content-length"]);
    if (!acceptableHumanSkinArchiveSize(length)) {
      res.statusCode = 413;
      res.end();
      return;
    }
    // A failed upload leaves the previous complete archive available.
    const key: string = `${match[1]}/${match[2]}`;
    await mkdir(folder, { recursive: true });
    const upload: string = path.join(folder, randomUUID());
    try {
      await pipeline(req, createWriteStream(upload, { flags: "wx" }));
      const written: number = (await stat(upload)).size;
      if (written !== length || !acceptableHumanSkinArchiveSize(written)) {
        res.statusCode = 400;
        res.end();
        return;
      }
      await publishHumanSkinArchive(upload, file);
      skinArchives?.delete(key);
    } finally {
      await rm(upload, { force: true });
    }
    res.statusCode = 204;
    res.end();
  }

  async function servePrepare(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    if (
      req.headers.host !== host ||
      req.headers["sec-fetch-site"] !== "same-origin" ||
      req.headers.origin !== `http://${host}`
    ) {
      res.statusCode = 403;
      res.end();
      return;
    }
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.end();
      return;
    }
    // A preparation input is a small JSON document; one MiB is generous.
    const length: number = Number(req.headers["content-length"]);
    if (!Number.isSafeInteger(length) || length <= 0 || length > 1024 * 1024) {
      res.statusCode = 413;
      res.end();
      return;
    }
    const text: string | null = await readBody(req, length);
    let body: unknown;
    try {
      body = text === null ? null : JSON.parse(text);
    } catch {
      body = null;
    }
    if (text === null || body === null)
      return refuse(res, text === null ? 413 : 400, text === null
        ? "the preparation request exceeds its byte budget"
        : "the preparation request is not JSON");
    if (typeof body !== "object" || Array.isArray(body))
      return refuse(res, 400, "the preparation request is not an object");
    const record: Record<string, unknown> = body as Record<string, unknown>;
    const version: unknown = record.version;
    const identity: unknown = record.identity;
    const entry: unknown = record.entry;
    if (typeof version !== "string" || !/^v[1-9]\d{0,8}$/u.test(version))
      return refuse(res, 400, "the preparation request holds no version");
    if (
      typeof identity !== "string" ||
      !AutoMovieCoreSha256DigestPattern.test(identity)
    )
      return refuse(res, 400, "the preparation request holds no identity");
    if (typeof entry !== "string" || entry.length === 0)
      return refuse(res, 400, "the preparation request holds no entry");
    if (!("spec" in record))
      return refuse(res, 400, "the preparation request holds no spec");
    const entryFile: string | null = await resolvePrepareEntry(
      root,
      entry,
      modulePath,
    );
    if (entryFile === null)
      return refuse(res, 400, "the preparation entry escapes the production");
    const replace: boolean = record.replace === true;
    const hash: string = identity.slice("sha256:".length);
    const { folder, file } = resolveHumanSkinArchive(root, version, hash);
    const key: string = `${version}/${hash}`;
    // The archive may already be stored, by a previous page or process.
    if (!replace) {
      const existing = await stat(file).catch((): null => null);
      if (existing !== null && acceptableHumanSkinArchiveSize(existing.size)) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({ identity, bytes: existing.size, source: "hit" }),
        );
        return;
      }
    }
    const existingInFlight: IInFlightPrepare | undefined = preparing.get(key);
    let active: Promise<IHumanSkinPrepareOutcome>;
    if (
      existingInFlight !== undefined &&
      (!replace || existingInFlight.replace)
    ) {
      active = existingInFlight.promise;
    } else {
      const next: IInFlightPrepare = {
        promise: enqueue(
          folder,
          file,
          key,
          entryFile,
          identity,
          record.spec,
          replace,
        ),
        replace,
      };
      active = next.promise;
      preparing.set(key, next);
      void next.promise.then((): void => {
        if (preparing.get(key) === next) preparing.delete(key);
      });
    }
    const outcome: IHumanSkinPrepareOutcome = await active;
    if (!outcome.success)
      return refuse(res, outcome.type === "build" ? 501 : 500, outcome.message);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        identity,
        bytes: outcome.bytes,
        source: "prepared",
      }),
    );
  }

  /** Chain one preparation behind the server's current run. */
  function enqueue(
    folder: string,
    file: string,
    key: string,
    entryFile: string,
    identity: string,
    spec: unknown,
    replace: boolean,
  ): Promise<IHumanSkinPrepareOutcome> {
    const ran: Promise<IHumanSkinPrepareOutcome> = queue.then(
      (): Promise<IHumanSkinPrepareOutcome> =>
        execute(folder, file, key, entryFile, identity, spec, replace),
    );
    queue = ran.then((): void => undefined).catch((): void => undefined);
    return ran;
  }

  /**
   * Run one preparation and publish its archive, never throwing: the outcome
   * union carries every failure, and a rejection would poison the queue.
   */
  async function execute(
    folder: string,
    file: string,
    key: string,
    entryFile: string,
    identity: string,
    spec: unknown,
    replace: boolean,
  ): Promise<IHumanSkinPrepareOutcome> {
    // A concurrent writer may have completed the archive while this run
    // queued behind another preparation.
    if (!replace) {
      const existing = await stat(file).catch((): null => null);
      if (existing !== null && acceptableHumanSkinArchiveSize(existing.size))
        return { success: true, identity, bytes: existing.size };
    }
    const staged: string = path.join(folder, randomUUID());
    try {
      await mkdir(folder, { recursive: true });
      const outcome: IHumanSkinPrepareOutcome = await prepareRunner({
        entry: entryFile,
        spec,
        output: staged,
      }).catch(
        (error: unknown): IHumanSkinPrepareOutcome => ({
          success: false,
          type: "run",
          message: messageOf(error),
        }),
      );
      if (!outcome.success) return outcome;
      if (outcome.identity !== identity)
        return {
          success: false,
          type: "run",
          message: `the preparation reported identity ${outcome.identity}, not ${identity}`,
        };
      // Verify the staged archive stays inside the store's budget before
      // publishing so an invalid output never clobbers a prior valid archive.
      const stagedHandle: FileHandle = await open(staged, "r");
      let size: number;
      try {
        size = (await stagedHandle.stat()).size;
      } finally {
        await stagedHandle.close();
      }
      if (!acceptableHumanSkinArchiveSize(size))
        return {
          success: false,
          type: "run",
          message: `the prepared archive holds ${size} bytes, outside the store's budget`,
        };
      await publishHumanSkinArchive(staged, file);
      skinArchives?.delete(key);
      return { success: true, identity, bytes: size };
    } catch (error) {
      return { success: false, type: "run", message: messageOf(error) };
    } finally {
      await rm(staged, { force: true });
    }
  }

  /** Read a bounded JSON request body; null when it overflows. */
  async function readBody(
    req: IncomingMessage,
    maximum: number,
  ): Promise<string | null> {
    const chunks: Buffer[] = [];
    let total: number = 0;
    for await (const chunk of req) {
      total += (chunk as Buffer).byteLength;
      if (total > maximum) return null;
      chunks.push(chunk as Buffer);
    }
    return Buffer.concat(chunks).toString("utf8");
  }

  return {
    name: "automovie-human-skin",
    configureServer: configure,
    configurePreviewServer: configure,
  };
}

/** The default preparation child budget: half an hour. */
const PREPARE_TIMEOUT_MS: number = 30 * 60_000;

/** Answer a preparation failure with its machine-readable reason. */
function refuse(res: ServerResponse, status: number, error: string): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ error }));
}

/** The display text of any thrown value. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Resolve a preparation entry safely inside `root`. Supports sibling relative
 * paths (`./`, `../`) against `modulePath` and package-relative entries when a
 * subject module is served from a monorepo root, while rejecting every path
 * that escapes `root`.
 */
async function resolvePrepareEntry(
  root: string,
  entry: string,
  modulePath: string | undefined,
): Promise<string | null> {
  if (
    modulePath !== undefined &&
    (entry.startsWith("./") || entry.startsWith("../"))
  ) {
    const resolved: string = path.resolve(path.dirname(modulePath), entry);
    return isProductionCheckPathWithin(root, resolved) ? resolved : null;
  }
  const fromRoot: string = path.resolve(root, entry);
  if (!isProductionCheckPathWithin(root, fromRoot)) return null;
  if (modulePath === undefined) return fromRoot;
  const atRoot = await stat(fromRoot).catch((): null => null);
  if (atRoot !== null && atRoot.isFile()) return fromRoot;
  const resolvedRoot: string = path.resolve(root);
  let dir: string = path.dirname(modulePath);
  while (isProductionCheckPathWithin(resolvedRoot, dir)) {
    const candidate: string = path.resolve(dir, entry);
    if (isProductionCheckPathWithin(resolvedRoot, candidate)) {
      const info = await stat(candidate).catch((): null => null);
      if (info !== null && info.isFile()) return candidate;
    }
    const parent: string = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return fromRoot;
}
