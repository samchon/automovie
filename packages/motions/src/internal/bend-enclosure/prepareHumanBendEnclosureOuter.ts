import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_DEGREES } from "./HUMAN_BEND_ENCLOSURE_DEGREES";
import { HUMAN_BEND_ENCLOSURE_FLOOR } from "./HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureAt } from "./prepareHumanBendEnclosureAt";

/**
 * An outer angle `turn · atan2(y, x)` over `[low, high]` of its parameter.
 *
 * @param y The sinusoid of the angle's sine side.
 *
 * @param x The sinusoid of the angle's cosine side.
 *
 * @param turn The sign the reading takes.
 *
 * @returns The reader of the enclosure, degrees, not wrapped, from the
 * interval's start and end, degrees, the end not before the start, or null
 * where the vector may come within `FLOOR` of the origin.
 */
export function prepareHumanBendEnclosureOuter(
  y: IAutoMovieSwivelArcs.ISinusoid,
  x: IAutoMovieSwivelArcs.ISinusoid,
  turn: number,
): (low: number, high: number) => IHumanBendEnclosureInterval | null {
  const xAt: (angle: number) => number = prepareHumanBendEnclosureAt(x);
  const yAt: (angle: number) => number = prepareHumanBendEnclosureAt(y);
  const slope: number = Math.sqrt(
    x.b * x.b + x.c * x.c + y.b * y.b + y.c * y.c,
  );
  return (low: number, high: number): IHumanBendEnclosureInterval | null => {
    const centre: number = (low + high) / 2;
    const width: number = (high - low) / 2 / HUMAN_BEND_ENCLOSURE_DEGREES;
    const vx: number = xAt(centre);
    const vy: number = yAt(centre);
    const reach: number = Math.hypot(vx, vy) - width * slope;
    if (reach < HUMAN_BEND_ENCLOSURE_FLOOR) return null;
    const angle: number = Math.atan2(vy, vx) * HUMAN_BEND_ENCLOSURE_DEGREES;
    const spread: number =
      Math.min(Math.PI, (width * slope) / reach) * HUMAN_BEND_ENCLOSURE_DEGREES + HUMAN_BEND_ENCLOSURE_SLACK;
    const ends: IHumanBendEnclosureInterval = [
      turn * (angle - spread),
      turn * (angle + spread),
    ];
    return [Math.min(ends[0], ends[1]), Math.max(ends[0], ends[1])];
  };
}
