import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_DEGREES } from "./HUMAN_BEND_ENCLOSURE_DEGREES";
import { HUMAN_BEND_ENCLOSURE_FLOOR } from "./HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureAt } from "./prepareHumanBendEnclosureAt";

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
      Math.asin(values[0]) * HUMAN_BEND_ENCLOSURE_DEGREES - HUMAN_BEND_ENCLOSURE_SLACK,
      Math.asin(values[1]) * HUMAN_BEND_ENCLOSURE_DEGREES + HUMAN_BEND_ENCLOSURE_SLACK,
    ];
  };
}

/**
 * The full-turn sinusoid range on `[low, high]` of its parameter.
 * Parameter f: The sinusoid.
 * Returns: The reader of its least and greatest values from the interval's
 * start and end, degrees, the end not before the start.
 */
function prepareHumanBendEnclosureRange(
  f: IAutoMovieSwivelArcs.ISinusoid,
): (low: number, high: number) => IHumanBendEnclosureInterval {
  const at: (angle: number) => number = prepareHumanBendEnclosureAt(f);
  const amplitude: number = Math.hypot(f.b, f.c);
  const peak: number = Math.atan2(f.c, f.b) * HUMAN_BEND_ENCLOSURE_DEGREES;
  const peaks: (low: number, high: number) => boolean = prepareWithin(peak);
  const dips: (low: number, high: number) => boolean = prepareWithin(
    peak + 180,
  );
  return (low: number, high: number): IHumanBendEnclosureInterval => {
    const ends: IHumanBendEnclosureInterval = [at(low), at(high)];
    const least: number = Math.min(ends[0], ends[1]);
    const most: number = Math.max(ends[0], ends[1]);
    return amplitude > 0
      ? [
          dips(low, high) ? f.a - amplitude : least,
          peaks(low, high) ? f.a + amplitude : most,
        ]
      : [least, most];
  };
}

/**
 * Whether some full-turn shift of an angle, degrees, lies in `[low, high]`.
 */
function prepareWithin(angle: number): (low: number, high: number) => boolean {
  return (low: number, high: number): boolean =>
    angle + 360 * Math.ceil((low - angle) / 360) <= high;
}
