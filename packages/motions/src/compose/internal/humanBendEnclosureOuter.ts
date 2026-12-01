import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_FLOOR } from "./HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { humanBendEnclosureAt } from "./humanBendEnclosureAt";
import { HUMAN_BEND_ENCLOSURE_DEGREES } from "./HUMAN_BEND_ENCLOSURE_DEGREES";

/*
 * An outer angle `turn · atan2(y, x)` over `[low, high]` of its parameter.
 * Parameter y: The sinusoid of the angle's sine side.
 * Parameter x: The sinusoid of the angle's cosine side.
 * Parameter turn: The sign the reading takes.
 * Parameter low: The interval's start, degrees.
 * Parameter high: The interval's end, degrees, not before `low`.
 * Returns: The enclosure in degrees, not wrapped, or null where the vector
 * may come within `FLOOR` of the origin.
 */
export function humanBendEnclosureOuter(
  y: IAutoMovieSwivelArcs.ISinusoid,
  x: IAutoMovieSwivelArcs.ISinusoid,
  turn: number,
  low: number,
  high: number,
): IHumanBendEnclosureInterval | null {
  const centre: number = (low + high) / 2;
  const width: number = (high - low) / 2 / HUMAN_BEND_ENCLOSURE_DEGREES;
  const vx: number = humanBendEnclosureAt(x, centre);
  const vy: number = humanBendEnclosureAt(y, centre);
  const slope: number = Math.sqrt(
    x.b * x.b + x.c * x.c + y.b * y.b + y.c * y.c,
  );
  const reach: number = Math.hypot(vx, vy) - width * slope;
  if (reach < HUMAN_BEND_ENCLOSURE_FLOOR) return null;
  const angle: number = Math.atan2(vy, vx) * HUMAN_BEND_ENCLOSURE_DEGREES;
  const spread: number =
    Math.min(Math.PI, (width * slope) / reach) * HUMAN_BEND_ENCLOSURE_DEGREES + HUMAN_BEND_ENCLOSURE_SLACK;
  const ends: IHumanBendEnclosureInterval = [turn * (angle - spread), turn * (angle + spread)];
  return [Math.min(ends[0], ends[1]), Math.max(ends[0], ends[1])];
}
