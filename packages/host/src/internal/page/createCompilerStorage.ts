import type { IAutoMovieCompilerStorage } from "@automovie/compiler";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import * as path from "node:path";

import { hashBytes } from "../file/hashBytes";
import { hashText } from "../file/hashText";
import { readErrorCode } from "../file/readErrorCode";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";

/** Stage opaque compiler objects and serialize conditional publication across hosts. */
export function createCompilerStorage(root: string): IAutoMovieCompilerStorage {
  const folder: string = readProductionLayout(root).cache("compiler");
  function file(address: string): string {
    return path.join(folder, hashText(address) + ".bin");
  }
  async function read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null> {
    try {
      const bytes: Buffer = await readFile(file(address));
      return { generation: hashBytes(bytes), size: bytes.length, bytes };
    } catch (error) {
      if (readErrorCode(error) === "ENOENT") return null;
      throw error;
    }
  }
  return {
    read,
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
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
          if (readErrorCode(error) === "AUTOMOVIE_RESERVED")
            return false;
          throw error;
        }
        const prior: IAutoMovieCompilerStorage.IStored | null = await read(request.address);
        if ((prior?.generation ?? null) !== request.expected) return false;
        await writeFile(stage, request.bytes, { flag: "wx" });
        await rename(stage, target);
        return true;
      } finally {
        await Promise.all([
          rm(staging, { recursive: true }),
          ticket === undefined ? undefined : releaseRenderOutput(reservation, ticket),
        ]);
      }
    },
  };
}
