import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { divideModelArc, type IModelArc } from "./divideModelArc";

/** An elliptic arc's steps and the ellipse its corners lie on. */
export interface IModelArcReading extends IModelArc {
  /** Semi-axes of the ellipse through the corners, metres. */
  readonly radii: IAutoMovieProfilePoint;
}

/**
 * Read an elliptic arc's corners as an ellipse and equal steps.
 *
 * Edges that touch the arc have their corners farther out by the cosine of half
 * a step, as `RegularPolygon` of build123d `fce780c8c0`
 * (`src/build123d/objects_sketch.py`) turns an apothem into a radius.
 *
 * @throws {Error} If a semi-axis is not positive or the arc no part of a turn.
 */
export function readModelArc(arc: IAutoMovieModelEllipticArc): IModelArcReading {
  const { x, y }: IAutoMovieProfilePoint = arc.radii;
  for (const radius of [x, y])
    if (!(radius > 0 && radius < Infinity))
      throw new Error(`its arc's radius of ${radius} is no positive length`);
  const division: IModelArc = divideModelArc(arc.from, arc.to, arc.segments);
  const stretch: number =
    arc.touch === "face" ? 1 / Math.cos(division.step / 2) : 1;
  return { ...division, radii: { x: x * stretch, y: y * stretch } };
}
