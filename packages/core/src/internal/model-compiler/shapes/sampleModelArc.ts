import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { readModelArc } from "./readModelArc";

/**
 * The corners of an elliptic arc, in order.
 *
 * Follows `ellipse` of OpenJSCAD `4375468d31` (`primitives/ellipse.js`, MIT),
 * which steps the angle evenly and leaves out the repeated corner of a whole
 * ellipse.
 *
 * @throws {Error} If a semi-axis is not positive or the arc no part of a turn.
 */
export function sampleModelArc(
  arc: IAutoMovieModelEllipticArc,
): IAutoMovieProfilePoint[] {
  const { angles, radii } = readModelArc(arc);
  return angles.map(
    (angle: number): IAutoMovieProfilePoint => ({
      x: arc.center.x + radii.x * Math.cos(angle),
      y: arc.center.y + radii.y * Math.sin(angle),
    }),
  );
}
