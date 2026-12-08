import type { IAutoMovieAxisFrame } from "@automovie/interface";

import type { IHumanBendEnclosureInterval } from "../bend-enclosure/IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureExcess } from "../bend-enclosure/prepareHumanBendEnclosureExcess";
import type { ICharted } from "./ICharted";
import type { ILifted } from "./ILifted";
import type { IReserve } from "./IReserve";
import { NONE } from "./NONE";
import { prepareLifted } from "./prepareLifted";

/**
 * Prepare the least excess of an axis over both charts and every alias after
 * the rest frame's lift; none for an axis without a range.
 */
export function prepareUnmadeBoundCharted(
  middle: boolean,
  frame: IAutoMovieAxisFrame | undefined,
  reserve: IReserve | null,
): ICharted {
  if (reserve === null) return NONE;
  const { lo, hi } = reserve;
  const lifted: ILifted = prepareLifted(frame);
  const excess: (interval: IHumanBendEnclosureInterval) => number =
    prepareHumanBendEnclosureExcess(lo, hi);
  return (rig: IHumanBendEnclosureInterval): number => {
    const alternate: IHumanBendEnclosureInterval = middle
      ? [180 - rig[1], 180 - rig[0]]
      : [rig[0] + 180, rig[1] + 180];
    return Math.min(excess(lifted(rig)), excess(lifted(alternate)));
  };
}
