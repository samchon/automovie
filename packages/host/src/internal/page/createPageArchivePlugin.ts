import {
  AutoMovieCompiler,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";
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

import type { IStorageLimit } from "../production/IStorageLimit";
import { createProductionSdkReader } from "../production/imports/createProductionSdkReader";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IPageArchiveFailure } from "./IPageArchiveFailure";
import type { IPageArchiveHolds } from "./IPageArchiveHolds";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import type { IPageArchivePlugin } from "./IPageArchivePlugin";
import type { IPageArchivePluginOptions } from "./IPageArchivePluginOptions";
import type { IPageArchiveRequest } from "./IPageArchiveRequest";
import type { IPageArchiveRunner } from "./IPageArchiveRunner";
import type { IPageArchiveServer } from "./IPageArchiveServer";
import type { IPageArchiveStoreFailure } from "./IPageArchiveStoreFailure";
import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";
import { acceptablePageArchiveSize } from "./acceptablePageArchiveSize";
import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";
import { createCompilerStorage } from "./createCompilerStorage";
import { createPageArchiveHolds } from "./createPageArchiveHolds";
import { describePageArchiveFailure } from "./describePageArchiveFailure";
import { isPageArchiveProducer } from "./isPageArchiveProducer";
import { loadProductionEsbuild } from "./loadProductionEsbuild";
import { pageArchiveFailureStatus } from "./pageArchiveFailureStatus";
import { publishPageArchive } from "./publishPageArchive";
import { readPageArchiveLimit } from "./readPageArchiveLimit";
import { resolvePageArchive } from "./resolvePageArchive";
import { runPageArchivePreparation } from "./runPageArchivePreparation";
import { runResolvedArchive } from "./runResolvedArchive";
import { trimPageArchives } from "./trimPageArchives";
import { verifyPageArchive } from "./verifyPageArchive";

/**
 * Install the same loopback archive store for both Vite page hosts.
 *
 * `/__automovie/archive/<producer>` keeps the archives of any producer: `GET`
 * and `PUT` under `/<hash>`, `POST` to `/prepare` for one that a
 * Node child makes from an entry module, and `POST` to `/resolved` for one made
 * from a resolved input alone.
 *
 * For a resolved input, the compiler judges the input, writes the archive of the
 * kind that the producer's name states, and shares and stores the result. Its
 * findings answer a name of which it writes no archive. Neither path retries a
 * refusal through the other.
 *
 * An archive that this server serves or stores stays in use until it closes.
 * After each stored archive the store is trimmed to `automovie.archives`.
 */
export function createPageArchivePlugin(
  root: string,
  port: number,
  options?: IPageArchivePluginOptions,
): IPageArchivePlugin {
  const resolvedRoot: string = path.resolve(root);
  const host: string = `127.0.0.1:${port}`;
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(
    resolvedRoot,
  );
  let compiler: AutoMovieCompiler | undefined;
  const archives = options?.archives;
  const sdkIdentity = options?.sdkIdentity ??
    createProductionSdkReader(resolvedRoot, "process");
  const modulePath: string | undefined = options?.modulePath;
  const bundleCache: Map<string, string> | undefined =
    options?.bundleCache ??
    (options?.reuseBundles === true ? new Map<string, string>() : undefined);
  // Plugin-owned bounded resolved-bundle store partitioned by SDK identity so
  // concurrent builds under different SDK revisions never poison one another.
  const resolvedBundlesBySdk: Map<string, Map<string, string>> = new Map();
  function resolvedBundleStore(sdk: string): Map<string, string> {
    let store: Map<string, string> | undefined = resolvedBundlesBySdk.get(sdk);
    if (store === undefined) {
      if (resolvedBundlesBySdk.size >= MAX_RESOLVED_SDK_VERSIONS) {
        const oldestSdk: string | undefined = resolvedBundlesBySdk
          .keys()
          .next().value;
        if (oldestSdk !== undefined) resolvedBundlesBySdk.delete(oldestSdk);
      }
      store = new Map();
      resolvedBundlesBySdk.set(sdk, store);
    }
    return store;
  }
  const stagesDirectory: string =
    readProductionLayout(resolvedRoot).cache("archive-stages");
  const shutdown: AbortController = new AbortController();
  const signal: AbortSignal = shutdown.signal;
  const stderr: ((chunk: string) => void) | undefined = options?.stderr;
  const onPrepare: ((request: IPageArchiveRequest) => void) | undefined =
    options?.onPrepare;
  const timeoutMs: number = options?.prepareTimeoutMs ?? PREPARE_TIMEOUT_MS;
  const prepareRunner: IPageArchiveRunner =
    options?.prepare ??
    (async (request) => {
      const resolved = await resolvePrepareEsbuild(resolvedRoot, request.entry);
      if (!resolved.success) return resolved;
      return runPageArchivePreparation({
        root: resolved.buildRoot,
        entry: request.entry,
        spec: request.spec,
        output: request.output,
        onStage: request.onStage,
        stages: stagesDirectory,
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
  interface IPreparationProgress {
    readonly invocation: string;
    readonly listeners: Set<ServerResponse>;
  }
  interface IInFlightPrepare {
    readonly promise: Promise<IPageArchiveOutcome | IPageArchiveStoreFailure>;
    readonly replace: boolean;
    readonly progress: IPreparationProgress;
  }
  let queue: Promise<void> = Promise.resolve();
  const preparing: Map<string, IInFlightPrepare> = new Map();

  const active: Map<IncomingMessage, Promise<void>> = new Map();
  const limit: IStorageLimit = readPageArchiveLimit(resolvedRoot);
  const holds: IPageArchiveHolds = createPageArchiveHolds(resolvedRoot);
  let trimming: Promise<void> = Promise.resolve();

  /** Trim behind the present trim. A failed one only leaves too much. */
  function trim(): Promise<void> {
    trimming = trimming
      .then(async (): Promise<void> => {
        await trimPageArchives(resolvedRoot, limit);
      })
      .catch((error: unknown): void => {
        console.error("The archive cache was not trimmed:", messageOf(error));
      });
    return trimming;
  }

  function configure(server: IPageArchiveServer): void {
    server.middlewares.use(
      "/__automovie/archive",
      (req: IncomingMessage, res: ServerResponse): void => {
        const [, name, rest]: readonly (string | undefined)[] =
          /^\/([^/]+)(\/.+)$/u.exec(req.url ?? "") ?? [];
        if (name === undefined || !isPageArchiveProducer(name)) {
          res.statusCode = 403;
          res.end();
        } else admit(req, res, rest === "/resolved" ? "resolved" : rest === "/prepare", name, rest!);
      },
    );
  }

  function admit(
    req: IncomingMessage,
    res: ServerResponse,
    prepare: boolean | "resolved",
    producer: string,
    address: string,
  ): void {
    res.setHeader("Cache-Control", "no-store");
    if (signal.aborted) {
      res.statusCode = req.method === "GET" ? 204 : 503;
      res.end();
      return;
    }
    const task: Promise<void> = (
      prepare
        ? servePrepare(req, res, prepare === "resolved", producer)
        : serve(req, res, producer, address)
    )
      .catch((error: unknown): void => {
        if (res.destroyed) return;
        if (res.headersSent) res.destroy();
        else if (signal.aborted) refuse(res, 503, "archive store closed");
        else if (prepare) refuse(res, 500, messageOf(error));
        else {
          res.statusCode = pageArchiveFailureStatus(req.method, error);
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
    await trimming;
    await holds.release();
    if (options?.bundleCache === undefined) bundleCache?.clear();
    resolvedBundlesBySdk.clear();
  }

  async function serve(
    req: IncomingMessage,
    res: ServerResponse,
    producer: string,
    address: string,
  ): Promise<void> {
    const match: RegExpExecArray | null =
      /^\/([0-9a-f]{64})$/u.exec(address);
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
    const { folder, file } = resolvePageArchive(
      resolvedRoot,
      producer,
      match[1]!,
      await sdkIdentity(),
    );
    if (req.method === "GET" || req.method === "PUT") await holds.hold(file);
    if (req.method === "GET") {
      const held: Uint8Array | undefined = archives?.read(file);
      if (held !== undefined) {
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader("Content-Length", held.byteLength);
        res.end(held);
        return;
      }
      // Measure and stream the same file even if another page replaces it.
      const fill = archives?.beginFill(file);
      let entry: FileHandle;
      try {
        entry = await open(file, "r");
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code === "EISDIR") {
          refuseSize(res);
          return;
        }
        throw error;
      }
      try {
        const info = await entry.stat();
        const size: number = info.size;
        if (!info.isFile() || !acceptablePageArchiveSize(size)) {
          refuseSize(res);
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
    if (!acceptablePageArchiveSize(length)) {
      res.statusCode = 413;
      res.end();
      return;
    }
    // A failed upload leaves the previous complete archive available.
    await mkdir(folder, { recursive: true });
    const upload: string = path.join(folder, randomUUID());
    try {
      await pipeline(req, createWriteStream(upload, { flags: "wx" }), {
        signal,
      });
      await publishPageArchive(
        producer,
        upload,
        file,
        `sha256:${match[1]}`,
        length,
        signal,
      );
      archives?.delete(file);
      void trim();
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
    producer: string,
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
    // The input is read whole, like the archive made from it.
    const length: number = Number(req.headers["content-length"]);
    if (
      !Number.isSafeInteger(length) ||
      length <= 0 ||
      length > PAGE_ARCHIVE_BYTES
    ) {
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
      const input: string | null = identityOf(record.preparation);
      if (
        input === null ||
        (record.replace !== undefined && typeof record.replace !== "boolean") ||
        Object.keys(record).some((key: string): boolean => !RESOLVED_FIELDS.has(key))
      )
        return refuse(res, 400, "Expected a resolved preparation with its identity.");
      const session: AutoMovieCompiler = compiler ??= new AutoMovieCompiler();
      const currentSdk: string = await sdkIdentity();
      // Capture the SDK-scoped Map for this request so an in-flight older SDK
      // build never writes its bundle into a newer SDK revision's store.
      const sdkBundles: Map<string, string> = resolvedBundleStore(currentSdk);
      const replace: boolean = record.replace === true;
      if (replace) sdkBundles.clear();
      const result: Awaited<ReturnType<AutoMovieCompiler["runJob"]>> =
        await session.runJob({
          name: producer,
          identity: input,
          sdkIdentity: currentSdk,
          maximumBytes: PAGE_ARCHIVE_BYTES,
          replace,
          storage,
          verify: (bytes: Uint8Array): Promise<string | null> =>
            refusalOf(producer, bytes, input),
          run: (cancellation: AbortSignal) =>
            runResolvedArchive(
              resolvedRoot,
              producer,
              record.preparation,
              cancellation,
              timeoutMs,
              stderr,
              {
                stages: stagesDirectory,
                bundle: async (esbuild, buildRoot, entryFile, report) => {
                  const key: string = `${buildRoot}\0${entryFile}`;
                  const hit: string | undefined = sdkBundles.get(key);
                  if (hit !== undefined) return hit;
                  const compiled: string = await bundlePageArchivePreparation(
                    esbuild,
                    buildRoot,
                    entryFile,
                    report,
                  );
                  if (
                    !sdkBundles.has(key) &&
                    sdkBundles.size >= MAX_RESOLVED_BUNDLES_PER_SDK
                  ) {
                    const oldestKey: string | undefined = sdkBundles
                      .keys()
                      .next().value;
                    if (oldestKey !== undefined) sdkBundles.delete(oldestKey);
                  }
                  sdkBundles.set(key, compiled);
                  return compiled;
                },
              },
            ),
        });
      signal.throwIfAborted();
      if (!result.success) {
        for (const { kind, reason } of result.errors)
          tell(producer, { subject: input, stage: kind, error: reason });
        res.statusCode = result.errors[0]?.kind === "result" ? 422 : 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(result.errors));
        return;
      }
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Content-Length", result.value.bytes.byteLength);
      res.setHeader("X-AutoMovie-Identity", result.value.identity);
      res.end(result.value.bytes);
      return;
    }
    const identity: unknown = record.identity;
    const entry: unknown = record.entry;
    if (
      typeof identity !== "string" ||
      !AutoMovieGeometrySha256DigestPattern.test(identity)
    )
      return refuse(res, 400, "the preparation request holds no identity");
    if (typeof entry !== "string" || entry.length === 0)
      return refuse(res, 400, "the preparation request holds no entry");
    if (!("spec" in record))
      return refuse(res, 400, "the preparation request holds no spec");
    if (record.subject !== undefined && typeof record.subject !== "string")
      return refuse(res, 400, "the preparation request names no subject");
    const subject: string = record.subject || entry;
    const entryFile: string | null = await resolvePrepareEntry(
      resolvedRoot,
      entry,
      modulePath,
    );
    if (entryFile === null)
      return refuse(res, 400, "the preparation entry escapes the production");
    const replace: boolean = record.replace === true;
    const hash: string = identity.slice("sha256:".length);
    const { folder, file } = resolvePageArchive(
      resolvedRoot,
      producer,
      hash,
      await sdkIdentity(),
    );
    await holds.hold(file);
    // The archive may already be stored, by a previous page or process.
    if (!replace) {
      const existing = await stat(file).catch((): null => null);
      if (
        existing !== null &&
        existing.isFile() &&
        acceptablePageArchiveSize(existing.size)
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
    let active: IInFlightPrepare;
    if (
      existingInFlight !== undefined &&
      (!replace || existingInFlight.replace)
    ) {
      active = existingInFlight;
    } else {
      const progress: IPreparationProgress = { invocation: randomUUID(), listeners: new Set() };
      const next: IInFlightPrepare = {
        progress,
        promise: enqueue(
          producer,
          folder,
          file,
          entryFile,
          identity,
          record.spec,
          replace,
          progress,
        ).then((outcome) => {
          // Told once, however many requests share the run.
          if (!outcome.success && !signal.aborted)
            tell(producer, failureOf(subject, outcome));
          return outcome;
        }).finally((): void => {
          if (preparing.get(file) === next) preparing.delete(file);
        }),
        replace,
      };
      preparing.set(file, next);
      active = next;
    }
    const { invocation, listeners }: IPreparationProgress = active.progress;
    if (req.headers.accept === "application/json-seq") listeners.add(res);
    const outcome: IPageArchiveOutcome | IPageArchiveStoreFailure = await active.promise;
    listeners.delete(res);
    signal.throwIfAborted();
    if (res.destroyed) return;
    // Once a stage has reached this subscriber, the terminal record carries
    // any refusal. Other clients still receive the ordinary HTTP response.
    if (res.headersSent) {
      const result: object = outcome.success
        ? { success: true, identity, bytes: outcome.bytes, source: "prepared" }
        : { success: false, status: outcome.type === "build" ? 501 : 500, ...failureOf(subject, outcome) };
      res.end(`\x1e${JSON.stringify({ type: "result", invocation, ...result })}\n`);
      return;
    }
    if (!outcome.success)
      return refuse(
        res,
        outcome.type === "build" ? 501 : 500,
        failureOf(subject, outcome),
      );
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

  /** Tell the command's reader of a failed preparation. */
  function tell(
    producer: string,
    failure: IPageArchiveFailure,
  ): void {
    const line: string = describePageArchiveFailure(producer, failure);
    if (stderr === undefined) process.stderr.write(line);
    else stderr(line);
  }

  /** Chain one preparation behind the server's current run. */
  function enqueue(
    producer: string,
    folder: string,
    file: string,
    entryFile: string,
    identity: string,
    spec: unknown,
    replace: boolean,
    progress: IPreparationProgress,
  ): Promise<IPageArchiveOutcome | IPageArchiveStoreFailure> {
    const ran: Promise<IPageArchiveOutcome | IPageArchiveStoreFailure> = queue.then(
      (): Promise<IPageArchiveOutcome | IPageArchiveStoreFailure> =>
        execute(producer, folder, file, entryFile, identity, spec, replace, progress),
    );
    queue = ran.then((): void => undefined).catch((): void => undefined);
    return ran;
  }

  /**
   * Run one preparation and publish its archive, never throwing: the outcome
   * union carries every failure, and a rejection would poison the queue.
   */
  async function execute(
    producer: string,
    folder: string,
    file: string,
    entryFile: string,
    identity: string,
    spec: unknown,
    replace: boolean,
    progress: IPreparationProgress,
  ): Promise<IPageArchiveOutcome | IPageArchiveStoreFailure> {
    signal.throwIfAborted();
    // A concurrent writer may have completed the archive while this run
    // queued behind another preparation.
    if (!replace) {
      const existing = await stat(file).catch((): null => null);
      if (
        existing !== null &&
        existing.isFile() &&
        acceptablePageArchiveSize(existing.size)
      )
        return { success: true, identity, bytes: existing.size };
    } else if (bundleCache !== undefined) {
      evictBundleEntriesForFile(bundleCache, entryFile);
    }
    const { invocation, listeners }: IPreparationProgress = progress;
    const staged: string = path.join(folder, invocation);
    try {
      await mkdir(folder, { recursive: true });
      signal.throwIfAborted();
      const request: IPageArchiveRequest = {
        signal,
        entry: entryFile,
        spec,
        output: staged,
        // @reference [RFC 7464](https://www.rfc-editor.org/rfc/rfc7464#section-2.2) frames each UTF-8 JSON text with RS and LF.
        onStage(stage: string): void {
          if (signal.aborted || listeners.size === 0) return;
          const record: string = `\x1e${JSON.stringify({ type: "stage", invocation, stage })}\n`;
          for (const listener of listeners) {
            if (listener.destroyed || listener.writableEnded) {
              listeners.delete(listener);
              continue;
            }
            if (!listener.headersSent) {
              listener.setHeader("Content-Type", "application/json-seq");
              listener.setHeader("X-AutoMovie-Invocation", invocation);
            }
            listener.write(record);
          }
        },
      };
      onPrepare?.(request);
      signal.throwIfAborted();
      const outcome: IPageArchiveOutcome = await prepareRunner(
        request,
      ).catch(
        (error: unknown): IPageArchiveOutcome => ({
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
          stage: "report",
          message: `the preparation reported identity ${outcome.identity}, not ${identity}`,
        };
      await publishPageArchive(
        producer,
        staged,
        file,
        identity,
        outcome.bytes,
        signal,
      );
      archives?.delete(file);
      void trim();
      return outcome;
    } catch (error) {
      return { success: false, type: "store", message: messageOf(error) };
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
    name: "automovie-archive",
    close,
    configureServer: configure,
    configurePreviewServer: configure,
  };
}

/** The default preparation child budget: half an hour. */
const PREPARE_TIMEOUT_MS: number = 30 * 60_000;

/** Maximum distinct SDK revisions retained in the resolved-bundle store. */
const MAX_RESOLVED_SDK_VERSIONS: number = 4;

/** Maximum compiled bundles retained per SDK revision. */
const MAX_RESOLVED_BUNDLES_PER_SDK: number = 16;

/** Say that the stored bytes are no archive the store would keep. */
function refuseSize(res: ServerResponse): void {
  res.statusCode = 204;
  res.setHeader("X-AutoMovie-Archive-Refusal", "size");
  res.end();
}

/** Answer a refused request, or a failed preparation with its subject and stage. */
function refuse(
  res: ServerResponse,
  status: number,
  reason: string | IPageArchiveFailure,
): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(
    JSON.stringify(typeof reason === "string" ? { error: reason } : reason),
  );
}

/** Name the subject and the stage of a failed preparation. */
function failureOf(
  subject: string,
  outcome: Exclude<IPageArchiveOutcome | IPageArchiveStoreFailure, { success: true }>,
): IPageArchiveFailure {
  return {
    subject,
    stage: outcome.type === "run" ? (outcome.stage ?? "run") : outcome.type,
    error: outcome.message,
  };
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

/** What the request of a resolved archive may hold. */
const RESOLVED_FIELDS: ReadonlySet<string> = new Set([
  "preparation",
  "replace",
]);

/** The identity that a resolved input states. Whoever makes the archive compares it with the content. */
function identityOf(input: unknown): string | null {
  return typeof input === "object" && input !== null && "identity" in input &&
    typeof input.identity === "string" && AutoMovieGeometrySha256DigestPattern.test(input.identity)
    ? input.identity
    : null;
}

/** Why bytes are no archive of a producer for this identity, or null when they are. */
async function refusalOf(
  producer: string,
  bytes: Uint8Array,
  identity: string,
): Promise<string | null> {
  async function* read(): AsyncGenerator<Buffer> {
    yield Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  try {
    await verifyPageArchive(
      producer,
      read,
      bytes.byteLength,
      bytes.byteLength,
      identity,
    );
    return null;
  } catch (error) {
    return messageOf(error);
  }
}
