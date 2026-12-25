import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import { readFile } from "node:fs/promises";

import { hashBytes } from "../file/hashBytes";
import type { IMotionTakeArtifact } from "./IMotionTakeArtifact";
import { resolveMotionTakePath } from "./resolveMotionTakePath";

/**
 * Read and structurally decode the exact bytes of one production-relative artifact.
 */
export async function readMotionTakeArtifact(
  root: string,
  reference: string,
  film: IAutoMovieCompilerFilm,
): Promise<IMotionTakeArtifact> {
  const bytes: Buffer = await readFile(
    await resolveMotionTakePath(root, reference, "read"),
  );
  const decoded: ReturnType<IAutoMovieCompilerFilm["readTake"]> = film.readTake(
    bytes,
  );
  if (!decoded.success)
    throw new Error(
      `${reference}: ${decoded.errors.map((error) => error.reason).join("\n")}`,
      { cause: decoded.errors },
    );
  return { take: decoded.value, bytes, sha256: hashBytes(bytes) };
}
