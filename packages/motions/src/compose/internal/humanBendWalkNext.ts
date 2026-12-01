import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { prepareHumanBendSearchContinued } from "./humanBendSearchContinued";
import type { IHumanBendWalkSolved } from "./IHumanBendWalkSolved";
import type { IHumanBendWalkSearch } from "./IHumanBendWalkSearch";
import { humanBendWalkWalked } from "./humanBendWalkWalked";

/*
 * The next request of a sequence: continued from the last one's seed, else
 * solved cold; none where no place is allowed. A cold swivel is read on the
 * turn nearest the last seed's, so two seeds of one branch interpolate the
 * short way.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The stage of one request; from the last request's seed, or null for
 * the first, it returns the allowed candidate and its seed, or null.
 */
export function prepareHumanBendWalkNext(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  request: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "point" | "rotation">,
) => (last: IAutoMovieSwivelSeed | null) => IHumanBendWalkSolved | null {
  const prepareSearch: ReturnType<typeof prepareHumanBendSearchContinued> =
    prepareHumanBendSearchContinued(body, side);
  return (
    request: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "point" | "rotation">,
  ) => {
    const search: IHumanBendWalkSearch = prepareSearch(request);
    return (last: IAutoMovieSwivelSeed | null): IHumanBendWalkSolved | null => {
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
    };
  };
}
