import type { IAutoMovieCompilerStorage } from "@automovie/compiler";
import { randomBytes } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  open,
  readFile,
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
      if ((await readGeneration(target)) !== request.expected) return false;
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
    async read(
      address: string,
    ): Promise<IAutoMovieCompilerStorage.IStored | null> {
      try {
        const stored: Buffer = await readFile(file(address));
        await touchFile(file(address));
        // A slice of a Buffer shares its memory, and the reader of these bytes needs a copy.
        const head: number = Math.min(GENERATION_BYTES, stored.length);
        return {
          generation: stored.toString("hex", 0, head),
          size: stored.length - head,
          bytes: new Uint8Array(stored.buffer, stored.byteOffset + head, stored.length - head),
        };
      } catch (error) {
        if (readErrorCode(error) === "ENOENT") return null;
        throw error;
      }
    },
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      const stored: boolean = await publish(request);
      if (stored) await trimmer.stored(GENERATION_BYTES + request.bytes.length);
      return stored;
    },
  };
}

/** Bytes of the generation at the head of a file, which keep numbers behind it aligned. */
const GENERATION_BYTES: number = 16;

/** The generation of a stored object, or null when there is none. */
async function readGeneration(file: string): Promise<string | null> {
  let handle: FileHandle;
  try {
    handle = await open(file, "r");
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
  try {
    const head: Buffer = Buffer.alloc(GENERATION_BYTES);
    return head.toString(
      "hex",
      0,
      (await handle.read(head, 0, head.length, 0)).bytesRead,
    );
  } finally {
    await handle.close();
  }
}
