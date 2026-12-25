import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";

/**
 * Give the frame in whose axes a statement compares and the frame that is compared.
 *
 * @param wanted Where the frame of a path or of an addition has to be, or `null` for a
 *   statement that compares two frames.
 */
export function comparedFrames(
  { statement, frames }: IAutoMovieResolvedStatement,
  wanted: AutoMovieKinematicsBaseChecking.IWanted | null,
): readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] {
  if (wanted === null) return [frames[0]!, frames[1]!];
  if (statement.type !== "addition") return [frames[1]!, frames[0]!];
  // Each frame of the list stands before the one whose axes its shift has.
  const before: number = statement.on.slice(0, wanted.target).filter(
    ({ type }): boolean => type === "frame",
  ).length;
  return [WORLD_FRAME, frames[2 * before]!];
}
