import { AutoMovieCoreMotionTake } from "@automovie/core";
import type { IAutoMovieMotionTake } from "@automovie/interface";
import { readFile } from "node:fs/promises";

import { hashBytes } from "../file/hashBytes";
import { resolveMotionTakePath } from "./resolveMotionTakePath";

/**
 * Read and admit the exact bytes of one production-relative artifact.
 */
export async function readMotionTakeArtifact(
  root: string,
  reference: string,
): Promise<{ take: IAutoMovieMotionTake; sha256: string }> {
  const bytes: Buffer = await readFile(
    await resolveMotionTakePath(root, reference, "read"),
  );
  let raw: unknown;
  try {
    raw = JSON.parse(bytes.toString("utf8"));
  } catch (cause) {
    throw new Error(`take-schema: malformed JSON in ${reference}`, { cause });
  }
  return {
    take: AutoMovieCoreMotionTake.admitMotionTake(raw),
    sha256: hashBytes(bytes),
  };
}
