import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_FLOOR } from "./HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { humanBendEnclosureAt } from "./humanBendEnclosureAt";
import { HUMAN_BEND_ENCLOSURE_DEGREES } from "./HUMAN_BEND_ENCLOSURE_DEGREES";

/*
 * The middle angle `asin(s)` over `[low, high]` of its parameter.
 * Parameter sine: The sinusoid of the angle's sine.
 * Parameter low: The interval's start, degrees.
 * Parameter high: The interval's end, degrees, not before `low`.
 * Returns: The enclosure in degrees, or null where the angle may come within
 * `FLOOR` of its right angle.
 */
export function humanBendEnclosureMiddle(
  sine: IAutoMovieSwivelArcs.ISinusoid,
  low: number,
  high: number,
): IHumanBendEnclosureInterval | null {
  const values: IHumanBendEnclosureInterval = humanBendEnclosureRange(sine, low, high);
  const pole: number = Math.sqrt(1 - HUMAN_BEND_ENCLOSURE_FLOOR * HUMAN_BEND_ENCLOSURE_FLOOR);
  if (values[0] < -pole || values[1] > pole) return null;
  return [
    Math.asin(values[0]) * HUMAN_BEND_ENCLOSURE_DEGREES - HUMAN_BEND_ENCLOSURE_SLACK,
    Math.asin(values[1]) * HUMAN_BEND_ENCLOSURE_DEGREES + HUMAN_BEND_ENCLOSURE_SLACK,
  ];
}

/*
 * The full-turn sinusoid range on `[low, high]` of its parameter.
 * Parameter f: The sinusoid.
 * Parameter low: The interval's start, degrees.
 * Parameter high: The interval's end, degrees, not before `low`.
 * Returns: Its least and greatest values.
 */
function humanBendEnclosureRange(
  f: IAutoMovieSwivelArcs.ISinusoid,
  low: number,
  high: number,
): IHumanBendEnclosureInterval {
  const ends: IHumanBendEnclosureInterval = [humanBendEnclosureAt(f, low), humanBendEnclosureAt(f, high)];
  let least: number = Math.min(ends[0], ends[1]);
  let most: number = Math.max(ends[0], ends[1]);
  const amplitude: number = Math.hypot(f.b, f.c);
  if (amplitude > 0) {
    const peak: number = Math.atan2(f.c, f.b) * HUMAN_BEND_ENCLOSURE_DEGREES;
    if (within(peak, low, high)) most = f.a + amplitude;
    if (within(peak + 180, low, high)) least = f.a - amplitude;
  }
  return [least, most];
}

/*
 * Whether some full-turn shift of an angle, degrees, lies in `[low, high]`.
 */
function within(angle: number, low: number, high: number): boolean {
  return angle + 360 * Math.ceil((low - angle) / 360) <= high;
}
