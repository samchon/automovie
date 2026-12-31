import type { IAutoMovieCompilerJobRequest, IAutoMovieCompilerStorage } from "@automovie/compiler";
import type { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  open,
  rename,
  rm,
  stat,
  utimes,
  writeFile,
  type FileHandle,
} from "node:fs/promises";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readErrorCode } from "../file/readErrorCode";
import { isReadOnlyError } from "../file/isReadOnlyError";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";
import type { IPageArchiveTrimmer } from "./IPageArchiveTrimmer";
import { createPageArchiveTrimmer } from "./createPageArchiveTrimmer";
import { readPageArchiveLimit } from "./readPageArchiveLimit";

/**
 * Stage opaque compiler objects and serialize conditional publication across
 * hosts.
 *
 * Each file begins with a number drawn when it was written, which is its generation, so nobody
 * digests an object to know whether it was replaced. Whoever reads the bytes tests them.
 *
 * A result gets a new address whenever its program or its declaration's name
 * changes, so old ones pile up. Each read therefore renews the time of the last
 * use, and `trimmer` holds the production's archives and results within
 * `automovie.archives`. The compiler makes a dropped one again.
 */
export function createCompilerStorage(
  root: string,
  trimmer: IPageArchiveTrimmer = createPageArchiveTrimmer(
    root,
    readPageArchiveLimit(root),
  ),
  signal?: AbortSignal,
  trials?: AsyncLocalStorage<IAutoMovieCompilerJobRequest.ITrial>,
): IAutoMovieCompilerStorage {
  const folder: string = readProductionLayout(root).cache("compiler");
  function file(address: string): string {
    return path.join(folder, hashText(address) + ".bin");
  }
  async function publish(
    request: IAutoMovieCompilerStorage.IWrite,
  ): Promise<boolean> {
    signal?.throwIfAborted();
    await mkdir(folder, { recursive: true });
    const target: string = file(request.address);
    const reservation: string = target + ".lock";
    const staging: string = await mkdtemp(path.join(folder, ".render-"));
    const stage: string = path.join(staging, "object");
    let ticket: string | undefined;
    async function install(): Promise<boolean> {
      try {
        ticket = await reserveRenderOutput(staging, reservation, target);
      } catch (error) {
        if (readErrorCode(error) === "AUTOMOVIE_RESERVED") return false;
        throw error;
      }
      const header = { payload: false, ...(signal && { signal }) };
      const trial = trials?.getStore();
      const release = trial?.reserve(GENERATION_BYTES);
      try {
        trial?.debit("traversed", GENERATION_BYTES + request.bytes.length);
        await writeFile(stage, [randomBytes(GENERATION_BYTES), request.bytes], {
          flag: "wx",
          signal,
        });
      } finally {
        release?.();
      }
      // A trim can retire an object while the new bytes are being staged.
      const current = await readObject(target, header, false, trial);
      if ((current?.generation ?? null) !== request.expected) return false;
      signal?.throwIfAborted();
      await rename(stage, target);
      return true;
    }
    let installed = false;
    const failures: unknown[] = [];
    try {
      installed = await install();
    } catch (cause) {
      failures.push(cause);
    }
    const cleanup = await Promise.allSettled([
      rm(staging, { recursive: true }),
      ticket === undefined ? undefined : releaseRenderOutput(reservation, ticket),
    ]);
    for (const result of cleanup)
      if (result.status === "rejected") failures.push(result.reason);
    if (failures.length > 1)
      throw new AggregateError(failures, "Compiler storage publication failed.", { cause: failures[0] });
    if (failures.length) throw failures[0];
    return installed;
  }
  return {
    read: (address) => readObject(file(address)),
    readBounded: (address, options) => readObject(file(address), options, true, trials?.getStore()),
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      const stored: boolean = await publish(request);
      if (stored) await trimmer.stored(GENERATION_BYTES + request.bytes.length);
      return stored;
    },
  };
}

/** Bytes of the generation at the head of a file, which keep numbers behind it aligned. */
const GENERATION_BYTES: number = 16;

/** Measure and read one opened generation even if publication replaces its path. */
function readObject(file: string): Promise<IAutoMovieCompilerStorage.IStored | null>;
function readObject(
  file: string,
  options: IAutoMovieCompilerStorage.IReadOptions,
  renew?: boolean,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): Promise<IAutoMovieCompilerStorage.IReadResult | null>;
async function readObject(
  file: string,
  { signal, maximumBytes, payload }: IAutoMovieCompilerStorage.IReadOptions = {},
  renew: boolean = true,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): Promise<IAutoMovieCompilerStorage.IReadResult | null> {
  signal?.throwIfAborted();
  let handle: FileHandle;
  try {
    handle = await open(file, "r");
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
  let dropHead: (() => void) | undefined;
  let dropBytes: (() => void) | undefined;
  try {
    const original: Awaited<ReturnType<FileHandle["stat"]>> = await handle.stat();
    const length: number = original.size;
    const header: number = Math.min(length, GENERATION_BYTES);
    dropHead = trial?.reserve(header);
    trial?.debit("traversed", header);
    const head: Buffer = Buffer.alloc(header);
    await readBytes(handle, head, 0, signal);
    const generation: string = head.toString("hex");
    const size: number = length - head.length;
    const metadata: boolean = payload === false ||
      (maximumBytes !== undefined && size > maximumBytes);
    if (!metadata) {
      dropBytes = trial?.reserve(size);
      trial?.debit("traversed", size);
    }
    const bytes: Uint8Array | null = metadata ? null : new Uint8Array(size);
    if (bytes !== null) await readBytes(handle, bytes, head.length, signal);
    if (renew) {
      // Renew the generation we actually read, never a newer replacement.
      const now = new Date();
      try {
        await handle.utimes(now, now);
      } catch (error) {
        const code: unknown = readErrorCode(error);
        if (code === "ENOENT") {
          // The generation was already dropped.
        } else if (!isReadOnlyError(error)) throw error;
        else {
          // Windows refuses futime on a read-only handle. Renew the path only
          // while it still names the generation this handle read.
          const current = await stat(file).catch((): null => null);
          if (
            current !== null &&
            current.dev === original.dev &&
            current.ino === original.ino &&
            current.size === original.size
          )
            await utimes(file, now, now).catch((cause: unknown): void => {
              if (readErrorCode(cause) !== "ENOENT" && !isReadOnlyError(cause))
                throw cause;
            });
        }
      }
    }
    signal?.throwIfAborted();
    return { generation, size, bytes };
  } finally {
    try {
      await handle.close();
    } finally {
      dropHead?.();
      dropBytes?.();
    }
  }
}

/** A short read advances only by the bytes the filesystem supplied. */
async function readBytes(
  handle: FileHandle,
  bytes: Uint8Array,
  position: number,
  signal?: AbortSignal,
): Promise<void> {
  signal?.throwIfAborted();
  let offset: number = 0;
  while (offset < bytes.length) {
    const { bytesRead } = await handle.read(
      bytes, offset, bytes.length - offset, position + offset,
    );
    signal?.throwIfAborted();
    if (bytesRead === 0) throw new Error("Truncated compiler object");
    offset += bytesRead;
  }
}
