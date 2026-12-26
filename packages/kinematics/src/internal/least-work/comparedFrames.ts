import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";

/**
 * Give the frame in whose axes a statement compares and the frame that is compared.
 *
 * @param wanted The original target in a path or addition, or `null` for a statement
 *   that compares two frames.
 */
export function comparedFrames(
  { statement, frames }: IAutoMovieResolvedStatement,
  wanted: Pick<AutoMovieKinematicsBaseChecking.IWanted, "target"> | null,
): readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] {
  if (wanted === null) return [frames[0]!, frames[1]!];
  if (statement.type !== "addition") return [frames[1]!, frames[0]!];
  // Each frame contributes its target and axes. Coordinates contribute neither.
  let place: number = 0;
  for (let i: number = 0; i < wanted.target; ++i)
    if (statement.on[i]!.type === "frame") place += 2;
  return [WORLD_FRAME, frames[place]!];
}
