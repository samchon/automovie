import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";

/**
 * How far the way of a compared value leaves its line, in tolerances for a squared radian of turn.
 *
 * A point leaves its line by half its arm for a squared radian and an angle by half a radian. The
 * arm is the greatest one of the bodies.
 *
 * @param tolerance Greatest error of the value.
 * @param scale What counts as one change of the row, in the unit of the value. For a wanted
 *   speed it is the tolerance of the speed in a second.
 */
export function sharpnessOf(
  bodies: IPoseProblem["bodies"],
  unit: AutoMovieStagingUnit,
  tolerance: number,
  scale: number = tolerance,
): number {
  const arm: number = unit === "deg" || unit === "deg/s"
    ? DEGREE
    : bodies.reduce(
        (most: number, { reach }): number => Math.max(most, reach),
        0,
      );
  return (tolerance * arm) / (2 * scale * scale);
}

const DEGREE: number = 180 / Math.PI;
