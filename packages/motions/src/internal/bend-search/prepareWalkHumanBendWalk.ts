import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHumanBendWalkSearch } from "./IHumanBendWalkSearch";
import type { IHumanBendWalkSolved } from "./IHumanBendWalkSolved";
import { humanBendWalkWalked } from "./humanBendWalkWalked";
import { prepareHumanBendSearchContinued } from "./prepareHumanBendSearchContinued";

/**
 * One allowed solve continued from a seed, walked while the refinement stops at
 * its bracket's end (the minimum lies beyond the step it may move), at most a
 * turn; none when it leaves the allowed places.
 *
 * @param solve The request.
 *
 * @returns The allowed candidate and its seed of the seed continued, or null.
 */
export function prepareWalkHumanBendWalk(
  solve: IAutoMovieMotionHumanBend.ISolve,
): (seed: IAutoMovieSwivelSeed) => IHumanBendWalkSolved | null {
  const search: IHumanBendWalkSearch = prepareHumanBendSearchContinued(
    solve.body,
    solve.side,
  )(solve);
  return (seed: IAutoMovieSwivelSeed): IHumanBendWalkSolved | null =>
    humanBendWalkWalked(search, seed);
}
