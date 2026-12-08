import { AutoMovieEngineSwingTwistBasis } from "@automovie/engine";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_FLOOR } from "./HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureRange } from "./prepareHumanBendEnclosureRange";

/**
 * The middle angle `asin(s)` over `[low, high]` of its parameter.
 *
 * @param sine The sinusoid of the angle's sine.
 *
 * @returns The reader of the enclosure, degrees, from the interval's start and
 * end, degrees, the end not before the start, or null where the angle may come
 * within `FLOOR` of its right angle.
 */
export function prepareHumanBendEnclosureMiddle(
  sine: IAutoMovieSwivelArcs.ISinusoid,
): (low: number, high: number) => IHumanBendEnclosureInterval | null {
  const range: (low: number, high: number) => IHumanBendEnclosureInterval =
    prepareHumanBendEnclosureRange(sine);
  const pole: number = Math.sqrt(
    1 - HUMAN_BEND_ENCLOSURE_FLOOR * HUMAN_BEND_ENCLOSURE_FLOOR,
  );
  return (low: number, high: number): IHumanBendEnclosureInterval | null => {
    const values: IHumanBendEnclosureInterval = range(low, high);
    if (values[0] < -pole || values[1] > pole) return null;
    return [
      Math.asin(values[0]) * AutoMovieEngineSwingTwistBasis.DEG - HUMAN_BEND_ENCLOSURE_SLACK,
      Math.asin(values[1]) * AutoMovieEngineSwingTwistBasis.DEG + HUMAN_BEND_ENCLOSURE_SLACK,
    ];
  };
}
