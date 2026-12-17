import type { IAutoMovieModelShapeTorus } from "@automovie/interface";

import { FILM_REFINEMENT } from "../../film-tolerance/FILM_REFINEMENT";
import { readGjkAdjacentDouble } from "../../physical-shape/gjk/readGjkAdjacentDouble";
import { divideModelCircle, type IModelArc } from "./divideModelArc";

/** The steps a torus is drawn with. */
export interface IModelTorusDivision extends IModelArc {
  /** Straight segments over its arc. */
  readonly segments: number;

  /** Distance of the corners of its bent centre line from its axis, metres. */
  readonly reach: number;
}

/**
 * Divide a torus into straight segments.
 *
 * @throws {Error} If its arc is no part of a circle or a step is too wide.
 */
export function divideModelTorus(
  shape: IAutoMovieModelShapeTorus,
): IModelTorusDivision {
  const segments: number = shape.segments ?? countSegments(shape);
  const circle: IModelArc = divideModelCircle(shape.arc, segments);
  return {
    ...circle,
    segments,
    reach:
      shape.radii === "face"
        ? shape.radius / Math.cos(circle.step / 2)
        : shape.radius,
  };
}

/**
 * Length of each straight segment of a torus along its centre line, metres: the
 * run a hand finds straight on a gymnast's ring or a hoop.
 *
 * It is the chord between two of the circle's corners, the length of a geometry
 * between two points in MuJoCo `da8449a12f` (`mjCGeom::Compile`,
 * `src/user/user_objects.cc`).
 *
 * @throws {Error} If its arc is no part of a circle or a step is too wide.
 */
export function measureModelTorusSegment(
  shape: IAutoMovieModelShapeTorus,
): number {
  const { reach, step }: IModelTorusDivision = divideModelTorus(shape);
  return 2 * reach * Math.sin(step / 2);
}

/**
 * The fewest segments whose middles stay within the film's refinement of the
 * circle, in quarters of a whole turn.
 *
 * A step of `2 acos(1 - error / radius)` leaves that error, and the error is at
 * most the radius, as `DoRound` of Clipper2 `4be4655`
 * (`CPP/Clipper2Lib/src/clipper.offset.cpp`) divides a circle. The multiple of
 * four and the share of a turn follow `Sphere` and `RevolveDivisions` of Manifold
 * `84d0258822` (`src/constructors.cpp`).
 */
function countSegments(shape: IAutoMovieModelShapeTorus): number {
  const error: number = Math.min(shape.radius, FILM_REFINEMENT);
  const turn: number =
    4 * Math.ceil(Math.PI / (4 * Math.acos(1 - error / shape.radius)));
  if (shape.arc === undefined) return turn;
  const share: number = (turn * (shape.arc.to - shape.arc.from)) / 360;
  return Math.max(1, Math.ceil(readGjkAdjacentDouble(share, false)));
}
