import type { IAutoMovieMotionHumanBend, IAutoMovieSwivelSeed } from "@automovie/interface";

import { humanBendSearchContinued } from "./humanBendSearchContinued";
import type { IHumanBendWalkSolved } from "./IHumanBendWalkSolved";
import type { IHumanBendWalkSearch } from "./IHumanBendWalkSearch";
import { humanBendWalkWalked } from "./humanBendWalkWalked";

/*
 * The next request of a sequence: continued from the last one's seed, else
 * solved cold; none where no place is allowed. A cold swivel is read on the
 * turn nearest the last seed's, so two seeds of one branch interpolate the
 * short way.
 * Parameter solve: The request.
 * Parameter last: The last request's seed, or null for the first.
 * Returns: The allowed candidate and its seed, or null.
 */
export function humanBendWalkNext(
  solve: IAutoMovieMotionHumanBend.ISolve,
  last: IAutoMovieSwivelSeed | null,
): IHumanBendWalkSolved | null {
  const search: IHumanBendWalkSearch = humanBendSearchContinued(solve);
  const kept: IHumanBendWalkSolved | null = last === null ? null : humanBendWalkWalked(search, last);
  if (kept !== null) return kept;
  const cold: ReturnType<IHumanBendWalkSearch> = search();
  if (typeof cold === "string" || cold.candidate.overshoot !== 0) return null;
  return last === null || last.branch !== cold.seed.branch
    ? cold
    : {
        candidate: cold.candidate,
        seed: {
          branch: cold.seed.branch,
          swivel:
            cold.seed.swivel -
            360 * Math.round((cold.seed.swivel - last.swivel) / 360),
        },
      };
}
