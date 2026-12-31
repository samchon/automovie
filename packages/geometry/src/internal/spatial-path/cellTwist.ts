import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import * as V from "../vectors/vector3";
import type { IPathSpan } from "./IPathSpan";
import { spanHeading } from "./spanHeading";
import { spanPoint } from "./spanPoint";
import { transportNormal } from "./transportNormal";

/**
 * Measure the turn about the last heading by which the shortest turn over a cell
 * misses the frame that does not twist.
 *
 * One reflection takes the first end of a step to the last one, and a second one
 * takes the reflected heading to the last heading. On a helix of curvature `k` and
 * torsion `w`, a step of length `s` misses the free side by `k^2 w^3 s^5 / 720`, and
 * the shortest turn alone by `k^2 w s^3 / 12`. A cell is bounded by its deviation and
 * not by its turn, so one that turns far is halved until each step turns by a quarter
 * of a radian or less.
 *
 * @reference Wang, Jüttler, Zheng and Liu (2008), "Computation of Rotation Minimizing
 *   Frames": the double reflection
 * @param span The span on which the cell lies.
 * @param first The first end of the cell.
 * @param last Its last end.
 * @param normal Upper side at the first end.
 * @param carried The same side after the shortest turn.
 * @returns Radians.
 */
export function cellTwist(
  span: IPathSpan,
  first: IPlace,
  last: IPlace,
  normal: IAutoMovieVector3,
  carried: IAutoMovieVector3,
): number {
  const free: IAutoMovieVector3 = carryFree(span, first, last, normal, HALVINGS);
  return atan2Binary64(
    V.dot(last.heading, V.cross(carried, free)),
    V.dot(carried, free),
  );
}

/** Carry a side over a part of a span without twist. */
function carryFree(
  span: IPathSpan,
  first: IPlace,
  last: IPlace,
  normal: IAutoMovieVector3,
  halvings: number,
): IAutoMovieVector3 {
  const along: IAutoMovieVector3 = V.normalize(V.subtract(last.point, first.point));
  if (
    halvings > 0 &&
    Math.min(V.dot(along, first.heading), V.dot(along, last.heading)) < NEAR
  ) {
    const parameter: number = (first.parameter + last.parameter) / 2;
    const middle: IPlace = {
      parameter,
      point: spanPoint(span, parameter),
      heading: spanHeading(span, parameter),
    };
    return carryFree(
      span,
      middle,
      last,
      carryFree(span, first, middle, normal, halvings - 1),
      halvings - 1,
    );
  }
  const between: IAutoMovieVector3 = V.subtract(
    last.heading,
    reflect(first.heading, along),
  );
  // The path turns back along its chord.
  if (V.length(between) <= UNIT_TOLERANCE)
    return transportNormal(first.heading, last.heading, normal);
  return reflect(reflect(normal, along), V.normalize(between));
}

/** Least cosine between a step and the heading at its ends, for a turn of a quarter of a radian. */
const NEAR: number = 0.992;

/**
 * Halvings of a cell at most. Only the step in which a path turns back at once uses
 * them all, and it is then shorter than a ten-thousandth of its cell.
 */
const HALVINGS: number = 14;

/** A place on a span. */
interface IPlace {
  readonly parameter: number;
  readonly point: IAutoMovieVector3;

  /** Unit direction in which the span is passed. */
  readonly heading: IAutoMovieVector3;
}

/** Reflect a vector in the plane across a unit direction. */
function reflect(
  value: IAutoMovieVector3,
  across: IAutoMovieVector3,
): IAutoMovieVector3 {
  return V.addScaled(value, across, -2 * V.dot(value, across));
}
