import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import * as V from "../vectors/vector3";
import type { IArcCell } from "./IArcCell";
import type { IPathSpan } from "./IPathSpan";
import type { ISpatialPathTable } from "./ISpatialPathTable";
import { arcParameters } from "./arcParameters";
import { cellTwist } from "./cellTwist";
import { pathUp } from "./pathUp";
import { preparePathSpans } from "./preparePathSpans";
import { spanHeading } from "./spanHeading";
import { spanPoint } from "./spanPoint";
import { transportNormal } from "./transportNormal";

// three.js 7817146 src/extras/core/Curve.js:397-441. Transport the
// transverse direction by the shortest turn and distribute the closing
// adjustment by arc distance because the table is not uniformly spaced.
/**
 * Measure a path in cells and carry its upper side along them without twist.
 *
 * The cells bound how far a chord stands from the curve, not how far the heading
 * turns. Each therefore keeps the twist that its shortest turn leaves out.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the frames of a curve and
 * of its closing
 */
export function spatialPathTable(
  path: IAutoMovieMotionSpatialPath,
): ISpatialPathTable | null {
  const spans: IPathSpan[] | null = preparePathSpans(path);
  if (!spans) return null;
  const cells: IArcCell[] = [];
  const ends: number[] = [];
  const initial: IAutoMovieVector3 = spanHeading(spans[0]!, 0);
  const right: IAutoMovieVector3 = V.cross(path.up ?? pathUp(initial), initial);
  if (V.length(right) <= 0) return null;
  const first: IAutoMovieVector3 = V.normalize(V.cross(initial, right));
  let normal: IAutoMovieVector3 = first;
  let tangent: IAutoMovieVector3 = initial;
  let length: number = 0;
  for (const span of spans) {
    const knots: readonly number[] | null = arcParameters(span, path.deviation);
    if (!knots) return null;
    // A curve in one plane has no twist to measure.
    const flat: boolean = V.dot(
      V.normalize(span.linear),
      V.cross(V.normalize(span.quadratic), V.normalize(span.cubic)),
    ) === 0;
    const leaving: IAutoMovieVector3 = spanHeading(span, 0);
    normal = transportNormal(tangent, leaving, normal);
    tangent = leaving;
    let previous: IAutoMovieVector3 = span.a;
    for (let i: number = 1; i < knots.length; i++) {
      const low: number = knots[i - 1]!;
      const high: number = knots[i]!;
      const next: IAutoMovieVector3 = spanPoint(span, high);
      const end: number = length + V.distance(previous, next);
      // Own cumulative arc length can overflow binary64.
      if (end <= length || end === Infinity) return null;
      const heading: IAutoMovieVector3 = spanHeading(span, high);
      const carried: IAutoMovieVector3 = transportNormal(tangent, heading, normal);
      const twist: number = flat
        ? 0
        : cellTwist(
            span,
            { parameter: low, point: previous, heading: tangent },
            { parameter: high, point: next, heading },
            normal,
            carried,
          );
      cells.push({ span, start: length, end, low, high, tangent, normal, twist });
      normal = twist === 0
        ? carried
        : V.addScaled(
            V.scale(carried, cosBinary64(twist)),
            V.cross(heading, carried),
            sinBinary64(twist),
          );
      tangent = heading;
      length = end;
      previous = next;
    }
    ends.push(length);
  }
  if (!path.closed) return { cells, length, closure: 0, ends, closed: false };
  const last: IAutoMovieVector3 = transportNormal(tangent, initial, normal);
  const closure: number = atan2Binary64(
    V.dot(initial, V.cross(last, first)),
    V.dot(last, first),
  );
  return { cells, length, closure, ends, closed: true };
}
