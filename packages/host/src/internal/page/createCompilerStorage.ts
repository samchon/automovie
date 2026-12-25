import type { IAutoMovieCompilerStorage } from "@automovie/compiler";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import * as path from "node:path";

import { hashBytes } from "../file/hashBytes";
import { hashText } from "../file/hashText";
import { readErrorCode } from "../file/readErrorCode";
import { touchFile } from "../file/touchFile";
import type { IStorageLimit } from "../production/IStorageLimit";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";
import { readPageArchiveLimit } from "./readPageArchiveLimit";
import { trimPageArchives } from "./trimPageArchives";

/**
 * Stage opaque compiler objects and serialize conditional publication across
 * hosts.
 *
 * A result gets a new address whenever its program or its declaration's name
 * changes, so old ones pile up. Each read therefore renews the time of the last
 * use, and after each stored object the production's archives and results are
 * trimmed to `automovie.archives`. The compiler makes a dropped one again.
 */
export function createCompilerStorage(root: string): IAutoMovieCompilerStorage {
  const folder: string = readProductionLayout(root).cache("compiler");
  const limit: IStorageLimit = readPageArchiveLimit(root);
  function file(address: string): string {
    return path.join(folder, hashText(address) + ".bin");
  }
  async function read(
    address: string,
  ): Promise<IAutoMovieCompilerStorage.IStored | null> {
    try {
      const bytes: Buffer = await readFile(file(address));
      await touchFile(file(address));
      // A slice of a Buffer shares its memory, and the reader of these bytes needs a copy.
      return {
        generation: hashBytes(bytes),
        size: bytes.length,
        bytes: new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.length),
      };
    } catch (error) {
      if (readErrorCode(error) === "ENOENT") return null;
      throw error;
    }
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
      const prior: IAutoMovieCompilerStorage.IStored | null = await read(
        request.address,
      );
      if ((prior?.generation ?? null) !== request.expected) return false;
      await writeFile(stage, request.bytes, { flag: "wx" });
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
    read,
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      const stored: boolean = await publish(request);
      // The object is stored. A failed trim only leaves too much.
      if (stored)
        await trimPageArchives(root, limit).catch((error: unknown): void => {
          console.error(
            "The stored compiler results were not trimmed:",
            error instanceof Error ? error.message : String(error),
          );
        });
      return stored;
    },
  };
}
