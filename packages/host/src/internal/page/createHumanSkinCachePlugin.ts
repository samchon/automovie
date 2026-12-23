import { AutoMovieCompiler, type IAutoMovieCompilerStorage } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";
import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import type * as Esbuild from "esbuild";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import {
  lstat,
  mkdir,
  open,
  realpath,
  rm,
  stat,
  type FileHandle,
} from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";
import { pipeline } from "node:stream/promises";

import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { readProductionSdkIdentity } from "../production/imports/readProductionSdkIdentity";
import type { IHumanSkinCachePlugin } from "./IHumanSkinCachePlugin";
import type { IHumanSkinCachePluginOptions } from "./IHumanSkinCachePluginOptions";
import type { IHumanSkinCacheServer } from "./IHumanSkinCacheServer";
import type { IHumanSkinPrepareOutcome } from "./IHumanSkinPrepareOutcome";
import type { IHumanSkinPrepareRequest } from "./IHumanSkinPrepareRequest";
import type { IHumanSkinPrepareRunner } from "./IHumanSkinPrepareRunner";
import { createCompilerStorage } from "./createCompilerStorage";
import { runResolvedSkin } from "./runResolvedSkin";
import { HUMAN_SKIN_ARCHIVE_BYTES } from "./HUMAN_SKIN_ARCHIVE_BYTES";
import { acceptableHumanSkinArchiveSize } from "./acceptableHumanSkinArchiveSize";
import { humanSkinCacheFailureStatus } from "./humanSkinCacheFailureStatus";
import { loadProductionEsbuild } from "./loadProductionEsbuild";
import { publishHumanSkinArchive } from "./publishHumanSkinArchive";
import { resolveHumanSkinArchive } from "./resolveHumanSkinArchive";
import { runHumanSkinPreparation } from "./runHumanSkinPreparation";

/**
 * Install the same loopback archive store for both Vite page hosts.
 *
 * The resolved SDK route accepts only verified preparations. The separate
 * human-skin transport serves the restricted executable's specimen archives.
 * Neither path retries a refusal through the other.
 *
 * @todo Waits for a producer record of `compiler` and `human`: a name, a
 *   version, the module that makes the bytes and the one that verifies them.
 *   Then one route serves the product of any body under the digest of that
 *   record and its input, kept by `createCompilerStorage`, and the skin routes,
 *   the check of the input's fields and the archive check leave the host.
 */
export function createHumanSkinCachePlugin(
  root: string,
  port: number,
  options?: IHumanSkinCachePluginOptions,
): IHumanSkinCachePlugin {
  const resolvedRoot: string = path.resolve(root);
  const host: string = `127.0.0.1:${port}`;
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(resolvedRoot);
  let compiler: AutoMovieCompiler | undefined;
  const skinArchives = options?.skinArchives;
  const sdkIdentity = options?.sdkIdentity ?? (() => readProductionSdkIdentity(resolvedRoot, "process"));
  const modulePath: string | undefined = options?.modulePath;
  const bundleCache: Map<string, string> | undefined =
    options?.bundleCache ??
    (options?.reuseBundles === true ? new Map<string, string>() : undefined);
  const shutdown: AbortController = new AbortController();
  const signal: AbortSignal = shutdown.signal;
  const stderr: ((chunk: string) => void) | undefined = options?.stderr;
  const onPrepare: ((request: IHumanSkinPrepareRequest) => void) | undefined =
    options?.onPrepare;
  const timeoutMs: number = options?.prepareTimeoutMs ?? PREPARE_TIMEOUT_MS;
  const prepareRunner: IHumanSkinPrepareRunner =
    options?.prepare ??
    (async (request) => {
      const resolved = await resolvePrepareEsbuild(resolvedRoot, request.entry);
      if (!resolved.success) return resolved;
      return runHumanSkinPreparation({
        root: resolved.buildRoot,
        entry: request.entry,
        spec: request.spec,
        output: request.output,
        esbuild: resolved.esbuild,
        timeoutMs,
        signal,
        ...(bundleCache === undefined ? {} : { bundleCache }),
        ...(stderr === undefined ? {} : { stderr }),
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

  const active: Map<IncomingMessage, Promise<void>> = new Map();

  function configure(server: IHumanSkinCacheServer): void {
    server.middlewares.use(
      "/__automovie/skin/prepare",
      (req: IncomingMessage, res: ServerResponse): void => admit(req, res, "resolved"),
    );
    server.middlewares.use(
      "/__automovie/human-skin/prepare",
      (req: IncomingMessage, res: ServerResponse): void => admit(req, res, true),
    );
    server.middlewares.use(
      "/__automovie/human-skin",
      (req: IncomingMessage, res: ServerResponse): void =>
        admit(req, res, false),
    );
  }

  function admit(
    req: IncomingMessage,
    res: ServerResponse,
    prepare: boolean | "resolved",
  ): void {
    res.setHeader("Cache-Control", "no-store");
    if (signal.aborted) {
      res.statusCode = req.method === "GET" ? 204 : 503;
      res.end();
      return;
    }
    const task: Promise<void> = (prepare ? servePrepare(req, res, prepare === "resolved") : serve(req, res))
      .catch((error: unknown): void => {
        if (res.destroyed) return;
        if (res.headersSent) res.destroy();
        else if (signal.aborted) refuse(res, 503, "skin cache closed");
        else if (prepare) refuse(res, 500, messageOf(error));
        else {
          res.statusCode = humanSkinCacheFailureStatus(req.method, error);
          res.end();
        }
      })
      .finally((): void => {
        active.delete(req);
      });
    active.set(req, task);
  }

  async function close(): Promise<void> {
    // An interrupted client cannot cancel a shared run. Only the server owns it.
    shutdown.abort();
    compiler?.close();
    for (const req of active.keys()) if (!req.complete) req.destroy();
    await Promise.all(active.values());
    if (options?.bundleCache === undefined) bundleCache?.clear();
  }

  async function serve(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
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
    const { folder, file } = resolveHumanSkinArchive(
      resolvedRoot,
      match[1]!,
      match[2]!,
      await sdkIdentity(),
    );
    if (req.method === "GET") {
      const held: Uint8Array | undefined = skinArchives?.read(file);
      if (held !== undefined) {
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("Content-Length", held.byteLength);
        res.end(held);
        return;
      }
      // Measure and stream the same file even if another page replaces it.
      const fill = skinArchives?.beginFill(file);
      let entry: FileHandle;
      try {
        entry = await open(file, "r");
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code === "EISDIR") {
          res.statusCode = 204;
          res.setHeader("X-AutoMovie-Skin-Refusal", "size");
          res.end();
          return;
        }
        throw error;
      }
      try {
        const info = await entry.stat();
        const size: number = info.size;
        if (!info.isFile() || !acceptableHumanSkinArchiveSize(size)) {
          res.statusCode = 204;
          res.setHeader("X-AutoMovie-Skin-Refusal", "size");
          res.end();
          return;
        }
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("Content-Length", size);
        if (fill === undefined)
          await pipeline(entry.createReadStream(), res, { signal });
        else {
          // Fill the host's memory once; later pages read no disk.
          const bytes: Buffer = await entry.readFile({ signal });
          signal.throwIfAborted();
          fill(bytes);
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
      await pipeline(req, createWriteStream(upload, { flags: "wx" }), {
        signal,
      });
      await publishHumanSkinArchive(upload, file, key, length, signal);
      skinArchives?.delete(file);
    } finally {
      await rm(upload, { force: true });
    }
    res.statusCode = 204;
    res.end();
  }

  async function servePrepare(
    req: IncomingMessage,
    res: ServerResponse,
    resolved: boolean,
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
      return refuse(
        res,
        text === null ? 413 : 400,
        text === null
          ? "the preparation request exceeds its byte budget"
          : "the preparation request is not JSON",
      );
    if (typeof body !== "object" || Array.isArray(body))
      return refuse(res, 400, "the preparation request is not an object");
    const record: Record<string, unknown> = body as Record<string, unknown>;
    if (resolved) {
      signal.throwIfAborted();
      if (
        !isPreparation(record.preparation) ||
        (record.replace !== undefined && typeof record.replace !== "boolean") ||
        Object.keys(record).some((key: string): boolean => key !== "preparation" && key !== "replace")
      )
        return refuse(res, 400, "Expected a resolved compiler skin preparation.");
      const session: AutoMovieCompiler = compiler ??= new AutoMovieCompiler();
      const result: Awaited<ReturnType<AutoMovieCompiler["prepareSkin"]>> =
        await session.prepareSkin({
          sdkIdentity: await sdkIdentity(),
          preparation: record.preparation,
          maximumBytes: HUMAN_SKIN_ARCHIVE_BYTES,
          replace: record.replace === true,
          storage,
          run: (preparation, cancellation) =>
            runResolvedSkin(resolvedRoot, preparation, cancellation, timeoutMs, stderr),
        });
      signal.throwIfAborted();
      if (!result.success) {
        res.statusCode = result.errors[0]?.kind === "archive" ? 422 : 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(result.errors));
        return;
      }
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Content-Length", result.value.archive.byteLength);
      res.setHeader("X-AutoMovie-Identity", result.value.identity);
      res.end(result.value.archive);
      return;
    }
    const version: unknown = record.version;
    const identity: unknown = record.identity;
    const entry: unknown = record.entry;
    if (typeof version !== "string" || !/^v[1-9]\d{0,8}$/u.test(version))
      return refuse(res, 400, "the preparation request holds no version");
    if (
      typeof identity !== "string" ||
      !AutoMovieGeometrySha256DigestPattern.test(identity)
    )
      return refuse(res, 400, "the preparation request holds no identity");
    if (typeof entry !== "string" || entry.length === 0)
      return refuse(res, 400, "the preparation request holds no entry");
    if (!("spec" in record))
      return refuse(res, 400, "the preparation request holds no spec");
    const entryFile: string | null = await resolvePrepareEntry(
      resolvedRoot,
      entry,
      modulePath,
    );
    if (entryFile === null)
      return refuse(res, 400, "the preparation entry escapes the production");
    const replace: boolean = record.replace === true;
    const hash: string = identity.slice("sha256:".length);
    const { folder, file } = resolveHumanSkinArchive(
      resolvedRoot,
      version,
      hash,
      await sdkIdentity(),
    );
    const key: string = `${version}/${hash}`;
    // The archive may already be stored, by a previous page or process.
    if (!replace) {
      const existing = await stat(file).catch((): null => null);
      if (
        existing !== null &&
        existing.isFile() &&
        acceptableHumanSkinArchiveSize(existing.size)
      ) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({ identity, bytes: existing.size, source: "hit" }),
        );
        return;
      }
    }
    signal.throwIfAborted();
    const existingInFlight: IInFlightPrepare | undefined = preparing.get(file);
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
      preparing.set(file, next);
      active = next.promise.finally((): void => {
        if (preparing.get(file) === next) preparing.delete(file);
      });
    }
    const outcome: IHumanSkinPrepareOutcome = await active;
    signal.throwIfAborted();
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
    signal.throwIfAborted();
    // A concurrent writer may have completed the archive while this run
    // queued behind another preparation.
    if (!replace) {
      const existing = await stat(file).catch((): null => null);
      if (
        existing !== null &&
        existing.isFile() &&
        acceptableHumanSkinArchiveSize(existing.size)
      )
        return { success: true, identity, bytes: existing.size };
    } else if (bundleCache !== undefined) {
      evictBundleEntriesForFile(bundleCache, entryFile);
    }
    const staged: string = path.join(folder, randomUUID());
    try {
      await mkdir(folder, { recursive: true });
      signal.throwIfAborted();
      const request: IHumanSkinPrepareRequest = {
        signal,
        entry: entryFile,
        spec,
        output: staged,
      };
      onPrepare?.(request);
      signal.throwIfAborted();
      const outcome: IHumanSkinPrepareOutcome = await prepareRunner(
        request,
      ).catch(
        (error: unknown): IHumanSkinPrepareOutcome => ({
          success: false,
          type: "run",
          message: messageOf(error),
        }),
      );
      signal.throwIfAborted();
      if (!outcome.success) return outcome;
      if (outcome.identity !== identity)
        return {
          success: false,
          type: "run",
          message: `the preparation reported identity ${outcome.identity}, not ${identity}`,
        };
      await publishHumanSkinArchive(staged, file, key, outcome.bytes, signal);
      skinArchives?.delete(file);
      return outcome;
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
    close,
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
 * Remove cached bundles whose normalized key targets `entryFile` so a
 * `replace: true` recovery rebuild never reuses a stale compiled bundle.
 */
function evictBundleEntriesForFile(
  bundleCache: Map<string, string>,
  entryFile: string,
): void {
  const suffix: string = `\0${path.resolve(entryFile)}`;
  for (const key of bundleCache.keys()) {
    if (key.endsWith(suffix)) bundleCache.delete(key);
  }
}

/**
 * Resolve `esbuild` and the matching package build root for `entryFile`
 * without ever walking above `resolvedRoot`.
 *
 * When a subject inside a monorepo package (such as `packages/human`) is
 * served from the monorepo root, the owning package declares `vite` or
 * `esbuild` while the monorepo root may declare neither. Checking package
 * directories from `path.dirname(entryFile)` up to `resolvedRoot` resolves
 * the owning package's `esbuild` and sets it as `absWorkingDir` while keeping
 * resolution strictly confined to `resolvedRoot`.
 */
async function resolvePrepareEsbuild(
  resolvedRoot: string,
  entryFile: string,
): Promise<
  | {
      readonly success: true;
      readonly esbuild: typeof Esbuild;
      readonly buildRoot: string;
    }
  | {
      readonly success: false;
      readonly type: "build";
      readonly message: string;
    }
> {
  const candidates: string[] = [];
  let dir: string = path.dirname(path.resolve(resolvedRoot, entryFile));
  while (isProductionCheckPathWithin(resolvedRoot, dir)) {
    const pkgInfo = await stat(path.join(dir, "package.json")).catch(
      (): null => null,
    );
    if (pkgInfo !== null && pkgInfo.isFile()) candidates.push(dir);
    if (dir === resolvedRoot) break;
    const parent: string = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  if (!candidates.includes(resolvedRoot)) candidates.push(resolvedRoot);

  let firstError: unknown;
  for (const candidateRoot of candidates) {
    try {
      const esbuild: typeof Esbuild = loadProductionEsbuild(candidateRoot);
      return { success: true, esbuild, buildRoot: candidateRoot };
    } catch (error) {
      firstError ??= error;
    }
  }
  return {
    success: false,
    type: "build",
    message: messageOf(firstError),
  };
}

/**
 * Verify that `candidate` lies strictly beneath `resolvedRoot` both lexically
 * and after `realpath` resolution so symlinks (files, broken links, or parent
 * directories) cannot redirect preparation outside the production root.
 */
async function verifyContainedEntryPath(
  resolvedRoot: string,
  realRoot: string,
  candidate: string,
): Promise<"file" | "missing" | "escape"> {
  if (
    candidate === resolvedRoot ||
    !isProductionCheckPathWithin(resolvedRoot, candidate)
  )
    return "escape";
  const linkInfo = await lstat(candidate).catch((): null => null);
  if (linkInfo !== null) {
    const targetInfo = await stat(candidate).catch((): null => null);
    if (targetInfo === null || !targetInfo.isFile()) return "escape";
    const realCandidate: string | null = await realpath(candidate).catch(
      (): null => null,
    );
    if (
      realCandidate === null ||
      realCandidate === realRoot ||
      !isProductionCheckPathWithin(realRoot, realCandidate)
    )
      return "escape";
    return "file";
  }
  // Missing leaf file: confirm the nearest existing ancestor directory does
  // not traverse a symlink outside `realRoot`.
  let ancestor: string = path.dirname(candidate);
  while (isProductionCheckPathWithin(resolvedRoot, ancestor)) {
    const realAncestor: string | null = await realpath(ancestor).catch(
      (): null => null,
    );
    if (realAncestor !== null) {
      return isProductionCheckPathWithin(realRoot, realAncestor)
        ? "missing"
        : "escape";
    }
    if (ancestor === resolvedRoot) break;
    const parent: string = path.dirname(ancestor);
    if (parent === ancestor) break;
    ancestor = parent;
  }
  return "escape";
}

/**
 * Resolve a preparation entry safely inside `resolvedRoot`.
 *
 * Every entry is rooted at the production root, so any path climbing outside
 * `resolvedRoot` (`../`, `..\`, `./../`, `a/../../`) is rejected before
 * `modulePath` lookup even when `modulePath` lives in a nested subdirectory.
 * Supports sibling relative paths (`./`, `.\`) against `modulePath` and
 * package-relative entries when a subject module is served from a monorepo
 * root, while rejecting every path or symlink that escapes `resolvedRoot` or
 * resolves to a directory.
 */
async function resolvePrepareEntry(
  resolvedRoot: string,
  entry: string,
  modulePath: string | undefined,
): Promise<string | null> {
  const realRoot: string = await realpath(resolvedRoot).catch(
    (): string => resolvedRoot,
  );
  const normalizedEntry: string = entry.replace(/\\/gu, "/");
  const fromRoot: string = path.resolve(resolvedRoot, normalizedEntry);
  if (
    fromRoot === resolvedRoot ||
    !isProductionCheckPathWithin(resolvedRoot, fromRoot)
  )
    return null;
  let resolvedModuleDir: string | undefined;
  if (modulePath !== undefined) {
    const candidateModule: string = path.resolve(resolvedRoot, modulePath);
    const moduleState: "file" | "missing" | "escape" =
      await verifyContainedEntryPath(resolvedRoot, realRoot, candidateModule);
    if (moduleState !== "escape")
      resolvedModuleDir = path.dirname(candidateModule);
  }
  if (resolvedModuleDir !== undefined && normalizedEntry.startsWith("./")) {
    const resolved: string = path.resolve(resolvedModuleDir, normalizedEntry);
    const state: "file" | "missing" | "escape" = await verifyContainedEntryPath(
      resolvedRoot,
      realRoot,
      resolved,
    );
    return state === "escape" ? null : resolved;
  }
  const rootState: "file" | "missing" | "escape" =
    await verifyContainedEntryPath(resolvedRoot, realRoot, fromRoot);
  if (rootState === "escape") return null;
  if (rootState === "file" || resolvedModuleDir === undefined) return fromRoot;
  let dir: string = resolvedModuleDir;
  while (isProductionCheckPathWithin(resolvedRoot, dir)) {
    const candidate: string = path.resolve(dir, normalizedEntry);
    const candidateState: "file" | "missing" | "escape" =
      await verifyContainedEntryPath(resolvedRoot, realRoot, candidate);
    if (candidateState === "escape") return null;
    if (candidateState === "file") return candidate;
    if (dir === resolvedRoot) break;
    const parent: string = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return fromRoot;
}

/** Check the wire envelope. The SDK checks the resolved content and identity. */
function isPreparation(input: unknown): input is IAutoMovieModelProducts.ISkinPreparation {
  if (typeof input !== "object" || !input || Array.isArray(input)) return false;
  if (!("identity" in input) || typeof input.identity !== "string" ||
    !AutoMovieGeometrySha256DigestPattern.test(input.identity)) return false;
  for (const key of ["parameters", "skeleton", "construction"]) {
    const field: unknown = Reflect.get(input, key);
    if (!field || typeof field !== "object" || Array.isArray(field)) return false;
  }
  return true;
}
