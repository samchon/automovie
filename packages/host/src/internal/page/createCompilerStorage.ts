import type { IAutoMovieCompilerStorage } from "@automovie/compiler";
import { randomBytes } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  open,
  rename,
  rm,
  writeFile,
  type FileHandle,
} from "node:fs/promises";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readErrorCode } from "../file/readErrorCode";
import { touchFile } from "../file/touchFile";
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
): IAutoMovieCompilerStorage {
  const folder: string = readProductionLayout(root).cache("compiler");
  function file(address: string): string {
    return path.join(folder, hashText(address) + ".bin");
  }
  async function publish(
    request: IAutoMovieCompilerStorage.IWrite,
  ): Promise<boolean> {
    await mkdir(folder, { recursive: true });
    const target: string = file(request.address);
    const reservation: string = target + ".lock";
    const staging: string = await mkdtemp(path.join(folder, ".render-"));
    const stage: string = path.join(staging, "object");
    let ticket: string | undefined;
    try {
      try {
        ticket = await reserveRenderOutput(staging, reservation, target);
      } catch (error) {
        if (readErrorCode(error) === "AUTOMOVIE_RESERVED") return false;
        throw error;
      }
      const current = await readObject(target, { payload: false }, false);
      if ((current?.generation ?? null) !== request.expected) return false;
      await writeFile(stage, [randomBytes(GENERATION_BYTES), request.bytes], {
        flag: "wx",
      });
      await rename(stage, target);
      return true;
    } finally {
      await Promise.all([
        rm(staging, { recursive: true }),
        ticket === undefined
          ? undefined
          : releaseRenderOutput(reservation, ticket),
      ]);
    }
  }
  return {
    read: (address) => readObject(file(address)),
    readBounded: (address, options) => readObject(file(address), options),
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
): Promise<IAutoMovieCompilerStorage.IReadResult | null>;
async function readObject(
  file: string,
  { signal, maximumBytes, payload }: IAutoMovieCompilerStorage.IReadOptions = {},
  renew: boolean = true,
): Promise<IAutoMovieCompilerStorage.IReadResult | null> {
  signal?.throwIfAborted();
  let handle: FileHandle;
  try {
    handle = await open(file, "r");
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
  try {
    const length: number = (await handle.stat()).size;
    const head: Buffer = Buffer.alloc(Math.min(length, GENERATION_BYTES));
    await readBytes(handle, head, 0, signal);
    const generation: string = head.toString("hex");
    const size: number = length - head.length;
    const metadata: boolean = payload === false ||
      (maximumBytes !== undefined && size > maximumBytes);
    const bytes: Uint8Array | null = metadata ? null : new Uint8Array(size);
    if (bytes !== null) await readBytes(handle, bytes, head.length, signal);
    if (renew) await touchFile(file);
    signal?.throwIfAborted();
    return { generation, size, bytes };
  } finally {
    await handle.close();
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
