import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanMeasurePlane } from "./IHumanMeasurePlane";
import type { IHumanMeasureRange } from "./IHumanMeasureRange";

/**
 * Find the plane of a measure that is defined by an extremum, alike on a skin that is only laid and on a finished mesh.
 *
 * @param value Reads what the range says in one plane.
 */
export function seekHumanMeasure(
  { between: [from, to], at }: IHumanMeasureRange,
  value: (plane: IHumanMeasurePlane) => number,
): IHumanMeasurePlane {
  const planeAt = (share: number): IHumanMeasurePlane => ({
    point: AutoMovieGeometrySolidVector.combine([
      [1 - share, from.point],
      [share, to.point],
    ]),
    normal: AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.combine([[1 - share, from.normal], [share, to.normal]]))!,
  });
  const way: 1 | -1 = at === "greatest" ? 1 : -1;
  const find = (low: number, high: number, steps: number): number => {
    let [best, most]: [number, number] = [low, -Infinity];
    for (let i: number = 0; i <= steps; ++i) {
      const share: number = low + (high - low) * i / steps;
      const now: number = way * value(planeAt(share));
      if (now > most) [best, most] = [share, now];
    }
    return best;
  };
  const near: number = find(0, 1, STEPS);
  return planeAt(
    find(Math.max(0, near - 1 / STEPS), Math.min(1, near + 1 / STEPS), FINER),
  );
}
/** Planes that are tried from end to end. On a shank they lie about 7 mm apart. */
const STEPS: number = 48;

/** Planes that are tried between both neighbours of the best one, because a height is asked for to 2 mm. */
const FINER: number = 16;
