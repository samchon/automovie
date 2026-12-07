import type { IAutoMovieAxisFrame } from "@automovie/interface";

import type { IHumanBendEnclosureInterval } from "../bend-enclosure/IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureCircular } from "../bend-enclosure/prepareHumanBendEnclosureCircular";
import type { ILifted } from "./ILifted";
import { prepareLifted } from "./prepareLifted";

/**
 * Prepare the least distance, degrees, from a clinical angle to an axis's
 * readings: the principal interval and the alternate chart's (a half turn for
 * an outer angle, the reflection about the right angle for the middle one),
 * lifted through the rest frame, with every full-turn alias.
 */
export function prepareDistance(
  neutral: number,
  frame: IAutoMovieAxisFrame | undefined,
): (rig: IHumanBendEnclosureInterval, middle: boolean) => number {
  const lifted: ILifted = prepareLifted(frame);
  return (rig: IHumanBendEnclosureInterval, middle: boolean): number => {
    const alternate: IHumanBendEnclosureInterval = middle
      ? [180 - rig[1], 180 - rig[0]]
      : [rig[0] + 180, rig[1] + 180];
    return Math.min(
      prepareHumanBendEnclosureCircular(lifted(rig))(neutral),
      prepareHumanBendEnclosureCircular(lifted(alternate))(neutral),
    );
  };
}
