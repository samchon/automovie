import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { divideModelArc, type IModelArc } from "./divideModelArc";

/**
 * The corners of an elliptic arc, in order.
 *
 * Follows `ellipse` of OpenJSCAD `4375468d31` (`primitives/ellipse.js`, MIT),
 * which steps the angle evenly and leaves out the repeated corner of a whole
 * ellipse. Edges that touch it have their corners farther out by the cosine of
 * half a step, as `RegularPolygon` of build123d `fce780c8c0`
 * (`src/build123d/objects_sketch.py`) turns an apothem into a radius.
 *
 * @throws {Error} If a semi-axis is not positive or the arc no part of a turn.
 */
export function sampleModelArc(
  arc: IAutoMovieModelEllipticArc,
): IAutoMovieProfilePoint[] {
  const { center, radii } = arc;
  for (const radius of [radii.x, radii.y])
    if (!(radius > 0 && radius < Infinity))
      throw new Error(`its arc's radius of ${radius} is no positive length`);
  const { angles, step }: IModelArc = divideModelArc(
    arc.from,
    arc.to,
    arc.segments,
  );
  const stretch: number = arc.touch === "face" ? 1 / Math.cos(step / 2) : 1;
  return angles.map(
    (angle: number): IAutoMovieProfilePoint => ({
      x: center.x + radii.x * stretch * Math.cos(angle),
      y: center.y + radii.y * stretch * Math.sin(angle),
    }),
  );
}
