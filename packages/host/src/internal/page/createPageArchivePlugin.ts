import {
  AutoMovieCompiler,
  type IAutoMovieCompilerJobRequest,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";
import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import {
  lstat,
  mkdir,
  open,
  realpath,
  rm,
  stat,
  writeFile,
  type FileHandle,
} from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";
import { finished, pipeline } from "node:stream/promises";
import { types } from "node:util";

import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import { absent } from "../file/absent";
import { hashText } from "../file/hashText";
import { createProductionSdkReader } from "../production/imports/createProductionSdkReader";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import type { IProductionLayout } from "../production/layout/IProductionLayout";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IBundleStore } from "./IBundleStore";
import type { IPageArchiveFailure } from "./IPageArchiveFailure";
import type { IPageArchiveHolds } from "./IPageArchiveHolds";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import type { IPageArchivePlugin } from "./IPageArchivePlugin";
import type { IPageArchivePluginOptions } from "./IPageArchivePluginOptions";
import type { IPageArchivePreparationProps } from "./IPageArchivePreparationProps";
import type { IPageArchiveProgram } from "./IPageArchiveProgram";
import type { IPageArchiveRequest } from "./IPageArchiveRequest";
import type { IPageArchiveServer } from "./IPageArchiveServer";
import type { IPageArchiveStoreFailure } from "./IPageArchiveStoreFailure";
import type { IPageArchiveTrimmer } from "./IPageArchiveTrimmer";
import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";
import { RESOLVED_ARCHIVE_ENTRY } from "./RESOLVED_ARCHIVE_ENTRY";
import { acceptablePageArchiveSize } from "./acceptablePageArchiveSize";
import { abortedPageArchivePreparation } from "./abortedPageArchivePreparation";
import { createBundleStore } from "./createBundleStore";
import { createCompilerStorage } from "./createCompilerStorage";
import { createPageArchiveAdmission } from "./createPageArchiveAdmission";
import { createPageArchiveHolds } from "./createPageArchiveHolds";
import { createPageArchiveQueue } from "./createPageArchiveQueue";
import { createPageArchiveTrimmer } from "./createPageArchiveTrimmer";
import { createResolvedArchiveDelivery } from "./createResolvedArchiveDelivery";
import { describePageArchiveFailure } from "./describePageArchiveFailure";
import { isPageArchiveProducer } from "./isPageArchiveProducer";
import { pageArchiveFailureStatus } from "./pageArchiveFailureStatus";
import { publishPageArchive } from "./publishPageArchive";
import { readPageArchiveLimit } from "./readPageArchiveLimit";
import { readPageArchiveProgram } from "./readPageArchiveProgram";
import { resolvePageArchive } from "./resolvePageArchive";
import { resolvePrepareEsbuild } from "./resolvePrepareEsbuild";
import { runPageArchivePreparation } from "./runPageArchivePreparation";
import { runResolvedArchive } from "./runResolvedArchive";
import { streamPageArchive } from "./streamPageArchive";
import { trimCacheFolder } from "./trimCacheFolder";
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
 * An archive that the host prepares is addressed by its input and by the program
 * that the entry bundles, so only an edit of that program prepares it again.
 *
 * An archive that this server serves or stores stays in use until it closes.
 * The store is trimmed to `automovie.archives` when what was stored can pass it, and at the close.
 */
export function createPageArchivePlugin(
  root: string,
  port: number,
  options?: IPageArchivePluginOptions,
): IPageArchivePlugin {
  const resolvedRoot: string = path.resolve(root);
  let realRoot: string | undefined;
  const host: string = `127.0.0.1:${port}`;
  const trimmer: IPageArchiveTrimmer = createPageArchiveTrimmer(
    resolvedRoot,
    readPageArchiveLimit(resolvedRoot),
  );
  const shutdown = new AbortController();
  const signal = shutdown.signal;
  // Closing the compiler can settle an HTTP caller before its child,
  // verifier or storage operation releases the last borrowed resource.
  const running = new Set<Promise<unknown>>();
  async function own<T>(start: () => Promise<T>): Promise<T> {
    signal.throwIfAborted();
    const result = start();
    running.add(result);
    try {
      return await result;
    } finally {
      running.delete(result);
    }
  }
  // Keep a single storage identity for joining jobs. Reads and conditional
  // writes inherit the dispatcher's trial even after the HTTP caller leaves.
  const trials = options?.beginTrial
    ? new AsyncLocalStorage<IAutoMovieCompilerJobRequest.ITrial>()
    : undefined;
  const objects = createCompilerStorage(resolvedRoot, trimmer, signal, trials);
  const storage: IAutoMovieCompilerStorage = {
    read: (address) => own(() => objects.read(address)),
    readBounded: (address, options) => own(() => objects.readBounded!(address, options)),
    store: (request) => own(() => objects.store(request)),
  };
  let compiler: AutoMovieCompiler | undefined;
  const archives = options?.archives;
  const sdkIdentity = options?.sdkIdentity ??
    createProductionSdkReader(resolvedRoot, "process");
  const modulePath: string | undefined = options?.modulePath;
  const bundles: IBundleStore<IPageArchiveProgram> = createBundleStore();
  // A bare URL can identify only one accepted owner. Explicit locators
  // remain bound to their own file and generation across subsequent requests.
  interface IAcceptedArchive {
    readonly entry: string;
    readonly program: string;
    readonly file: string;
    readonly generation: string;
  }
  const entries = new Map<string, Map<string, IAcceptedArchive>>();
  const layout: IProductionLayout = readProductionLayout(resolvedRoot);
  const store: string = layout.cache("archive");
  const programsFolder: string = layout.cache("archive-programs");
  const scriptFiles: Map<string, Promise<string>> = new Map();
  const writtenScripts: Set<string> = new Set();
  const stagesFolder: string = layout.cache("archive-stages");
  const stageTrimmer: IPageArchiveTrimmer = createPageArchiveTrimmer(
    resolvedRoot,
    { maximumBytes: STAGE_BYTES, maximumDays: null },
    async (): Promise<{ readonly kept: number }> => ({
      kept: await trimCacheFolder(stagesFolder, STAGE_BYTES),
    }),
  );
  const stages: IPageArchivePreparationProps["stages"] = {
    folder: stagesFolder,
    wrote: (bytes: number): void => void stageTrimmer.stored(bytes),
  };
  const acquire = createPageArchiveAdmission(signal);
  // A preparation keeps its parsed input while it waits for output space.
  // Never make it compete with its own output for the last reservation.
  const acquireInput = createPageArchiveAdmission(signal);
  const deliver = createResolvedArchiveDelivery(acquire, signal);
  const writing: Set<ServerResponse> = new Set();
  const stderr: ((chunk: string) => void) | undefined = options?.stderr;
  const onPrepare: ((request: IPageArchiveRequest) => void) | undefined =
    options?.onPrepare;
  const timeoutMs: number = options?.prepareTimeoutMs ?? PREPARE_TIMEOUT_MS;

  /** Write a bundled child script once per program digest for the life of this server. */
  function prepareScriptFile(identity: string, script: string): Promise<string> {
    const existing: Promise<string> | undefined = scriptFiles.get(identity);
    if (existing !== undefined) return existing;
    const file: string = path.join(
      programsFolder,
      `prepare-${process.pid}-${randomUUID()}.cjs`,
    );
    const pending: Promise<string> = mkdir(programsFolder, { recursive: true })
      .then(async (): Promise<string> => {
        await writeFile(file, script, { signal });
        writtenScripts.add(file);
        return file;
      })
      .catch(async (error: unknown): Promise<never> => {
        scriptFiles.delete(identity);
        await rm(file, { force: true }).catch((): void => {});
        throw error;
      });
    scriptFiles.set(identity, pending);
    return pending;
  }

  const prepareRunner = async (
    request: IPageArchiveRequest,
    { identity, bundle }: IPageArchiveProgram,
  ): Promise<IPageArchiveOutcome> => {
    if (options?.prepare !== undefined) return options.prepare(request);
    if (!bundle.success) return bundle;
    if (signal.aborted) return abortedPageArchivePreparation();
    const scriptFile: string = await prepareScriptFile(identity, bundle.script);
    if (signal.aborted) return abortedPageArchivePreparation();
    return runPageArchivePreparation({
      root: bundle.root,
      entry: request.entry,
      spec: request.spec,
      output: request.output,
      onStage: request.onStage,
      stages,
      esbuild: bundle.esbuild,
      script: bundle.script,
      scriptFile,
      timeoutMs,
      signal,
      ...(stderr === undefined ? {} : { stderr }),
    });
  };
  // One preparation per server at a time: a cold spike needs the machine's
  // memory, and parallel spikes would multiply the peak. Identical keys in
  // flight share one run, except a corrupt-recovery replacement never coalesces
  // onto an earlier non-replacing request that may short-circuit on disk.
  interface IPreparationProgress {
    readonly invocation: string;
    readonly listeners: Set<ServerResponse>;
    generation?: string;
  }
  const enqueue = createPageArchiveQueue<
    IPreparationProgress,
    IPageArchiveOutcome | IPageArchiveStoreFailure
  >();

  const active: Map<IncomingMessage, Promise<void>> = new Map();
  const holds: IPageArchiveHolds = createPageArchiveHolds(resolvedRoot);

  // A replacement rebuilds the program, but the server still owns the same
  // installation. A failed resolution must not poison a later preparation.
  const installations = new Map<string, ReturnType<typeof resolvePrepareEsbuild>>();
  function resolveBuild(root: string, entry: string): ReturnType<typeof resolvePrepareEsbuild> {
    const known = installations.get(entry);
    if (known) return known;
    const pending = resolvePrepareEsbuild(root, entry);
    installations.set(entry, pending);
    const forget = (): void => {
      if (installations.get(entry) === pending) installations.delete(entry);
    };
    void (async (): Promise<void> => {
      let result: Awaited<typeof pending>;
      try {
        result = await pending;
      } catch {
        forget();
        return;
      }
      if (!result.success) forget();
    })();
    return pending;
  }
  /** Identify the current file generation without reading its payload. */
  async function archiveGeneration(file: string): Promise<string | undefined> {
    try {
      const info = await lstat(file, { bigint: true });
      if (!info.isFile()) return "non-file";
      return `${info.dev}:${info.ino}:${info.size}:${info.mtimeNs}:${info.ctimeNs}`;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
      throw error;
    }
  }
  /** Verify a stored archive within the admission budget; returns a reason when invalid. */
  async function verifyStoredArchive(
    producer: string,
    file: string,
    identity: string,
    size: number,
  ): Promise<string | null> {
    let release: (() => void) | undefined;
    try {
      release = await acquire(size);
      signal.throwIfAborted();
      await verifyPageArchive(
        producer,
        () => createReadStream(file, { signal }),
        size,
        size,
        identity,
      );
      return null;
    } catch (error) {
      if (signal.aborted) throw error;
      return error instanceof Error ? error.message : String(error);
    } finally {
      release?.();
    }
  }
  /** Bundle an entry as its sources stand now, or anew for a replacement. */
  async function programOf(
    entry: string,
    replace: boolean,
  ): Promise<IPageArchiveProgram> {
    const sdk: string = await sdkIdentity();
    return readPageArchiveProgram(
      resolvedRoot,
      entry,
      sdk,
      bundles.open(sdk, replace),
      replace,
      resolveBuild,
    );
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

  let closing: Promise<void> | undefined;
  function close(): Promise<void> {
    return (closing ??= drain());
  }

  async function drain(): Promise<void> {
    // An interrupted client cannot cancel a shared run. Only the server owns it.
    const failures: unknown[] = [];
    function finish(release: () => void): void {
      try {
        release();
      } catch (cause) {
        failures.push(cause);
      }
    }
    shutdown.abort();
    finish(() => compiler?.close());
    for (const response of writing) finish(() => response.destroy());
    for (const req of active.keys()) if (!req.complete) finish(() => req.destroy());
    for (const result of await Promise.allSettled(active.values()))
      if (result.status === "rejected") failures.push(result.reason);
    while (running.size) await Promise.allSettled([...running]);
    finish(() => trials?.disable());
    const results = await Promise.allSettled([
      // The last trim must still see the archives this server holds.
      (async () => {
        try {
          await trimmer.close();
        } catch (cause) {
          failures.push(cause);
        }
        await holds.release();
      })(),
      stageTrimmer.close(),
      ...[...writtenScripts].map(
        (file: string): Promise<void> => rm(file, { force: true }),
      ),
    ]);
    writtenScripts.clear();
    scriptFiles.clear();
    finish(() => bundles.close());
    installations.clear();
    entries.clear();
    for (const result of results)
      if (result.status === "rejected") failures.push(result.reason);
    if (failures.length === 1) throw failures[0];
    if (failures.length)
      throw new AggregateError(failures, "Archive server shutdown failed.", { cause: failures[0] });
  }

  /** Keep the backing bytes reserved until Node has flushed or lost this response. */
  async function send(res: ServerResponse, bytes: Uint8Array | string): Promise<void> {
    if (res.destroyed) return;
    writing.add(res);
    try {
      res.end(bytes);
      await finished(res, { cleanup: true });
    } finally {
      writing.delete(res);
    }
  }

  async function serve(
    req: IncomingMessage,
    res: ServerResponse,
    producer: string,
    address: string,
  ): Promise<void> {
    const match: RegExpExecArray | null =
      /^\/([0-9a-f]{64})(?:\?revision=([0-9a-f-]{36}))?$/u.exec(address);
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
    const owners = entries.get(`${producer}/${match[1]}`);
    const revision = match[2];
    if (revision && (req.method !== "GET" || !owners?.has(revision)))
      return refuse(res, 404, "Unknown archive revision.");
    let accepted = revision ? owners?.get(revision) : undefined;
    if (req.method === "GET" && !revision && owners) {
      const candidates = [...owners.values()];
      const first = candidates[0]!;
      if (candidates.some((candidate) => candidate.entry !== first.entry))
        return refuse(res, 409, "Specify the accepted archive revision.");
      const current = await programOf(first.entry, false);
      accepted = candidates.find((candidate) => candidate.program === current.identity);
      if (!accepted || (!current.bundle.success && !options?.prepare)) {
        res.statusCode = 204;
        res.end();
        return;
      }
    }
    const { folder, file } = accepted
      ? { folder: path.dirname(accepted.file), file: accepted.file }
      : resolvePageArchive(store, producer, match[1]!, await sdkIdentity());
    if (req.method === "GET" || req.method === "PUT") await holds.hold(file);
    if (req.method === "GET") {
      const generation: string | undefined = await archiveGeneration(file);
      if (generation === "non-file") return refuseSize(res);
      if (accepted && generation !== undefined && accepted.generation !== generation)
        return refuse(res, 409, "The accepted archive was replaced.");
      const cached: Uint8Array | undefined = archives === undefined
        ? undefined
        : generation === undefined
          ? archives.read(file, accepted?.generation)
          : archives.read(file, generation);
      if (
        archives !== undefined &&
        generation !== undefined &&
        cached === undefined &&
        archives.read(file) !== undefined
      )
        archives.delete(file);
      const size = cached?.byteLength ?? (await lstat(file)).size;
      if (!acceptablePageArchiveSize(size)) return refuseSize(res);
      const version = generation ?? accepted?.generation;
      const cacheable = archives?.fits(file, size, version);
      const chunk = Math.min(64 * 1024, PAGE_ARCHIVE_BYTES);
      // Verification can require the entire header even for a streamed file.
      const reserved = size;
      const release = await acquire(reserved);
      try {
        signal.throwIfAborted();
        if (generation !== await archiveGeneration(file))
          return refuse(res, 409, "Archive changed while queued.");
        signal.throwIfAborted();
        if (res.destroyed) return;
        const bytes = cacheable && await archives?.fill(file, size, async () => {
          const entry = await open(file, "r");
          try {
            const info = await entry.stat();
            if (!info.isFile() || info.size !== size) return undefined;
            signal.throwIfAborted();
            const buffer = Buffer.allocUnsafeSlow(size);
            let offset: number = 0;
            while (offset < size) {
              const { bytesRead } = await entry.read(buffer, offset, size - offset, offset);
              signal.throwIfAborted();
              if (bytesRead === 0) throw new Error("Truncated archive");
              offset += bytesRead;
            }
            if (
              generation !== undefined &&
              (await archiveGeneration(file)) !== generation
            )
              return undefined;
            const reason = await refusalOf(producer, buffer, `sha256:${match[1]}`);
            if (reason !== null) throw new Error(reason);
            return buffer;
          } finally {
            await entry.close();
          }
        }, version);
        signal.throwIfAborted();
        if (res.destroyed) return;
        if (bytes) {
          if (bytes.byteLength !== size) return refuseSize(res);
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Content-Length", bytes.byteLength);
          await send(res, bytes);
          return;
        }
        // Measure and stream the same file, even after a concurrent replacement.
        const entry: FileHandle = await open(file, "r");
        try {
          const info = await entry.stat();
          if (!info.isFile() || info.size !== size) return refuseSize(res);
          await verifyPageArchive(
            producer,
            () => entry.createReadStream({ autoClose: false, start: 0, signal }),
            size,
            size,
            `sha256:${match[1]}`,
          );
          if ((await archiveGeneration(file)) !== generation)
            return refuse(res, 409, "Archive changed while reading.");
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Content-Length", info.size);
          writing.add(res);
          await streamPageArchive(entry, info.size, res, Math.min(chunk, reserved), signal);
        } finally {
          writing.delete(res);
          await entry.close();
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EISDIR") return refuseSize(res);
        throw error;
      } finally {
        release();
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
    const release = await acquire(length);
    try {
      signal.throwIfAborted();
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
      void trimmer.stored(length);
    } finally {
      try {
        await rm(upload, { force: true });
      } finally {
        release();
      }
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
    const release = await acquireInput(length);
    let drop: (() => void) | undefined;
    let releaseBody: (() => void) | undefined;
    let trial: IAutoMovieCompilerJobRequest.ITrial | undefined;
    const failures: unknown[] = [];
    try {
      signal.throwIfAborted();
      if (res.destroyed) return;
      trial = resolved ? options?.beginTrial?.() : undefined;
      if (!trials || !trial) return await prepareBody(req, res, resolved, producer, length);
      drop = trial.reserve(length, "admission");
      // UTF-16 decode and the serialized-size estimate of the parsed input
      // stay owned through the last consumer, including a queued delivery.
      releaseBody = trial.reserve(3 * length);
      await trials.run(trial, prepareBody, req, res, resolved, producer, length);
    } catch (cause) {
      failures.push(cause);
      throw cause;
    } finally {
      // Process RSS includes earlier requests. A failed sample must not
      // strand the server's admission or hide the original failure.
      for (const finish of [
        releaseBody, drop, () => trial?.sample("rss", process.resourceUsage().maxRSS * 1024), release,
      ])
        try {
          finish?.();
        } catch (cause) {
          failures.push(cause);
        }
      if (failures.length > 1)
        throw new AggregateError(failures, "Archive request failed.", { cause: failures[0] });
      if (failures.length) throw failures[0];
    }
  }

  async function prepareBody(
    req: IncomingMessage,
    res: ServerResponse,
    resolved: boolean,
    producer: string,
    length: number,
  ): Promise<void> {
    const trial = trials?.getStore();
    const release = trial?.reserve(length);
    let text: string | null;
    try {
      trial?.debit("traversed", length);
      trial?.checkpoint?.("archive request");
      text = await readBody(req, length);
    } finally {
      release?.();
    }
    signal.throwIfAborted();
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
      compiler ??= new AutoMovieCompiler({
        brands: types,
        // Transfer admission bounds HTTP writers. The compiler separately
        // charges private verification copies until settlement, even after
        // disconnect. Two overlapping copies need room for both in this cap.
        jobs: { maximumBytes: MEMORY_BUDGET_BYTES },
        ...(trials && { trial: () => trials.getStore() }),
      });
      const session: AutoMovieCompiler = compiler;
      const replace: boolean = record.replace === true;
      // The claimed identity is checked by the child. A request with new
      // content and an old claim must reach that check, even on a store hit.
      const preparation = record.preparation;
      const jobIdentity = AutoMovieCompiler.digest(preparation);
      const { identity: resolvedProgram, bundle }: IPageArchiveProgram =
        await programOf(RESOLVED_ARCHIVE_ENTRY, replace);
      // A failed build must reach the ordinary ordered job failure, never a stored hit.
      const program = bundle.success ? resolvedProgram : randomUUID();
      // A repair may join only a peer that saw this same stored generation.
      // A deliberate replacement without a prior object stays independent.
      let repair: string | undefined;
      if (replace && bundle.success) {
        const address = AutoMovieCompiler.jobAddress(producer, jobIdentity, program);
        try {
          repair = (await storage.readBounded!(address, { signal, payload: false }))?.generation;
        } catch {
          // The job owns storage warnings and fallback. Without a witness
          // no other replacement may join this request.
          signal.throwIfAborted();
          trial?.checkpoint?.("archive repair generation");
        }
      }
      return deliver(
        JSON.stringify([producer, jobIdentity, program]),
        replace,
        () => session.runJob({
          name: producer,
          identity: jobIdentity,
          sdkIdentity: program,
          maximumBytes: PAGE_ARCHIVE_BYTES,
          ...(trial && { trial }),
          replace,
          storage,
          verify: (bytes: Uint8Array): Promise<string | null> =>
            own(() => refusalOf(producer, bytes, input)),
          run: (cancellation: AbortSignal) => own(async () => {
            const archive = await runResolvedArchive(bundle, producer, preparation, {
              output: layout.cache(randomUUID()),
              ...(trial && { trial }),
              ...(bundle.success
                ? { scriptFile: await prepareScriptFile(program, bundle.script) }
                : {}),
              signal: cancellation,
              stages,
              timeoutMs,
              ...(stderr === undefined ? {} : { stderr }),
            });
            if ("stage" in archive) return archive;
            if (archive.identity !== input)
              return { stage: "report", message: "The archive belongs to a different resolved input." };
            // The job owns the complete request. The archive envelope and
            // HTTP response retain the producer's verified subject identity.
            return { identity: jobIdentity, bytes: archive.bytes };
          }),
        }).then((result) => {
          // Report the run once. Each joined writer gets its own response.
          if (!signal.aborted) {
            for (const warning of result.warnings ?? []) {
              const line = JSON.stringify(warning) + "\n";
              if (stderr === undefined) process.stderr.write(line);
              else stderr(line);
            }
            if (!result.success)
              for (const { kind, reason } of result.errors)
                tell(producer, { subject: input, stage: kind, error: reason });
          }
          return result;
        }),
        async (result) => {
          if (res.destroyed) return;
          if (!result.success) {
            res.statusCode = result.errors[0]?.kind === "result" ? 422 : 500;
            res.setHeader("Content-Type", "application/json");
            return send(res, JSON.stringify(result.errors));
          }
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Content-Length", result.value.bytes.byteLength);
          res.setHeader("X-AutoMovie-Identity", input);
          return send(res, result.value.bytes);
        },
        trial,
        repair,
      );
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
      (realRoot ??= await realpath(resolvedRoot)),
      entry,
      modulePath,
    );
    if (entryFile === null)
      return refuse(res, 400, "the preparation entry escapes the production");
    const replace: boolean = record.replace === true;
    const hash: string = identity.slice("sha256:".length);
    const program: IPageArchiveProgram = await programOf(entryFile, replace);
    const { folder, file } = resolvePageArchive(
      store,
      producer,
      hash,
      program.identity,
    );
    const reusable = program.bundle.success || options?.prepare !== undefined;
    const acceptedEntry: string = entryFile;
    function accept(generation: string | undefined): string {
      signal.throwIfAborted();
      if (!generation || generation === "non-file") throw new Error("Prepared archive disappeared.");
      const key = `${producer}/${hash}`;
      const owners = entries.get(key) ?? new Map<string, IAcceptedArchive>();
      let revision = [...owners].find(([, owner]) =>
        owner.entry === acceptedEntry && owner.file === file && owner.generation === generation,
      )?.[0];
      if (!revision) {
        // A replacement retires only this file. Old explicit locators miss.
        for (const [id, owner] of owners) if (owner.file === file && owner.generation !== generation) owners.delete(id);
        revision = randomUUID();
        owners.set(revision, { entry: acceptedEntry, program: program.identity, file, generation });
        entries.set(key, owners);
      }
      if (!res.headersSent) res.setHeader("X-AutoMovie-Revision", revision);
      return revision;
    }
    await holds.hold(file);
    // Do not recheck or warn twice about the same damaged generation
    // when a request later reaches the front of the queue.
    const observed = !replace && reusable ? await archiveGeneration(file) : undefined;
    if (observed !== undefined) {
      const existing = await lstat(file).catch(absent(null));
      if (existing?.isFile()) {
        const damaged = acceptablePageArchiveSize(existing.size)
          ? await verifyStoredArchive(producer, file, identity, existing.size)
          : "Invalid archive size";
        if (damaged === null && observed === await archiveGeneration(file)) {
          accept(observed);
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ identity, bytes: existing.size, source: "hit" }));
          return;
        }
        if (damaged !== null)
          tell(producer, {
            subject: identity,
            stage: "store",
            error: `The stored archive is damaged and is prepared again: ${damaged}`,
          });
      }
    }
    signal.throwIfAborted();
    const active = enqueue(
      hashText(JSON.stringify([file, entryFile, record.spec])),
      replace,
      () => ({ invocation: randomUUID(), listeners: new Set() }),
      async (progress) => {
        const outcome = await execute(
          producer, folder, file, entryFile, program, identity, record.spec, replace || !reusable, progress, observed,
        );
        // Told once, however many requests share the run.
        if (!outcome.success && !signal.aborted)
          tell(producer, failureOf(subject, outcome));
        return outcome;
      },
    );
    const { invocation, listeners }: IPreparationProgress = active.progress;
    const detach = (): void => { listeners.delete(res); };
    if (req.headers.accept === "application/json-seq" && !res.destroyed) {
      listeners.add(res);
      res.once("close", detach);
    }
    let outcome: IPageArchiveOutcome | IPageArchiveStoreFailure;
    try {
      outcome = await active.promise;
    } finally {
      res.off("close", detach);
      detach();
    }
    signal.throwIfAborted();
    if (res.destroyed) return;
    // A different server can replace the file after publication while the
    // first server is still cleaning up. Never retire a newer locator then.
    if (outcome.success && (!active.progress.generation ||
        active.progress.generation !== await archiveGeneration(file)))
      outcome = { success: false, type: "store", message: "Archive changed before acceptance." };
    signal.throwIfAborted();
    if (res.destroyed) return;
    const revision = outcome.success ? accept(active.progress.generation) : undefined;
    // Once a stage has reached this subscriber, the terminal record carries
    // any refusal. Other clients still receive the ordinary HTTP response.
    if (res.headersSent) {
      const result: object = outcome.success
        ? { success: true, identity, bytes: outcome.bytes, source: "prepared", revision }
        : {
            success: false,
            status: outcome.type === "build" ? 501 : 500,
            ...failureOf(subject, outcome),
          };
      res.end(
        `\x1e${JSON.stringify({ type: "result", invocation, ...result })}\n`,
      );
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

  /**
   * Run one preparation and publish its archive, never throwing: the outcome
   * union carries every failure, and a rejection would poison the queue.
   */
  async function execute(
    producer: string,
    folder: string,
    file: string,
    entryFile: string,
    program: IPageArchiveProgram,
    identity: string,
    spec: unknown,
    replace: boolean,
    progress: IPreparationProgress,
    observed: string | undefined,
  ): Promise<IPageArchiveOutcome | IPageArchiveStoreFailure> {
    signal.throwIfAborted();
    // A concurrent writer may have completed the archive while this run
    // queued behind another preparation.
    const queued = replace ? undefined : await archiveGeneration(file);
    if (queued !== undefined && queued !== observed) {
      const existing = await lstat(file).catch(absent(null));
      if (
        existing !== null &&
        existing.isFile() &&
        acceptablePageArchiveSize(existing.size)
      ) {
        const damaged = await verifyStoredArchive(producer, file, identity, existing.size);
        if (damaged === null && queued === await archiveGeneration(file)) {
          progress.generation = queued;
          return { success: true, identity, bytes: existing.size };
        }
        if (damaged !== null) tell(producer, {
          subject: identity,
          stage: "store",
          error: `The stored archive is damaged and is prepared again: ${damaged}`,
        });
      }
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
        program,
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
        async () => {
          const installed = await archiveGeneration(file);
          if (!installed) throw new Error("Prepared archive disappeared.");
          progress.generation = installed;
        },
      );
      archives?.delete(file);
      void trimmer.stored(outcome.bytes);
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
    const bytes = Buffer.allocUnsafeSlow(maximum);
    let total: number = 0;
    for await (const chunk of req) {
      signal.throwIfAborted();
      const part = chunk as Buffer;
      if (total + part.byteLength > maximum) return null;
      bytes.set(part, total);
      total += part.byteLength;
    }
    return total === maximum ? bytes.toString("utf8") : null;
  }

  return {
    name: "automovie-archive",
    close,
    configureServer: configure,
    configurePreviewServer: configure,
  };
}

/** Bytes of the stage results that preparations keep. */
const STAGE_BYTES: number = 1024 * 1024 * 1024;

/** The default preparation child budget: half an hour. */
const PREPARE_TIMEOUT_MS: number = 30 * 60_000;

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
  realRoot: string,
  entry: string,
  modulePath: string | undefined,
): Promise<string | null> {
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
