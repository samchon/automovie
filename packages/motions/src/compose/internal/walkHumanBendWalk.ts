import type { IAutoMovieMotionHumanBend, IAutoMovieSwivelSeed } from "@automovie/interface";

import { humanBendSearchContinued } from "./humanBendSearchContinued";
import type { IHumanBendWalkSolved } from "./IHumanBendWalkSolved";
import { humanBendWalkWalked } from "./humanBendWalkWalked";

/*
 * One allowed solve continued from a seed, walked while the refinement stops
 * at its bracket's end (the minimum lies beyond the step it may move), at
 * most a turn; none when it leaves the allowed places.
 * Parameter solve: The request.
 * Parameter seed: The seed continued.
 * Returns: The allowed candidate and its seed, or null.
 */
export function walkHumanBendWalk(
  solve: IAutoMovieMotionHumanBend.ISolve,
  seed: IAutoMovieSwivelSeed,
): IHumanBendWalkSolved | null {
  return humanBendWalkWalked(humanBendSearchContinued(solve), seed);
}
