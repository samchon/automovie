import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import * as V from "../vectors/vector3";
import type { IArcCell } from "./IArcCell";
import type { IPathSpan } from "./IPathSpan";
import type { ISpatialPathTable } from "./ISpatialPathTable";
import { arcParameters } from "./arcParameters";
import { pathUp } from "./pathUp";
import { preparePathSpans } from "./preparePathSpans";
import { spanHeading } from "./spanHeading";
import { spanPoint } from "./spanPoint";
import { transportNormal } from "./transportNormal";

// three.js 7817146 src/extras/core/Curve.js:397-441. Transport the
// transverse direction by the shortest turn and distribute the closing
// adjustment by arc distance because the table is not uniformly spaced.
/**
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
    let previous: IAutoMovieVector3 = span.a;
    for (let i: number = 1; i < knots.length; i++) {
      const low: number = knots[i - 1]!;
      const high: number = knots[i]!;
      const direction: IAutoMovieVector3 = spanHeading(span, low);
      normal = transportNormal(tangent, direction, normal);
      tangent = direction;
      const next: IAutoMovieVector3 = spanPoint(span, high);
      const end: number = length + V.distance(previous, next);
      // Own cumulative arc length can overflow binary64.
      if (end <= length || end === Infinity) return null;
      cells.push({ span, start: length, end, low, high, tangent, normal });
      length = end;
      previous = next;
    }
    ends.push(length);
  }
  const last: IAutoMovieVector3 = transportNormal(tangent, initial, normal);
  const closure: number = path.closed
    ? atan2Binary64(V.dot(initial, V.cross(last, first)), V.dot(last, first))
    : 0;
  return { cells, length, closure, ends, closed: path.closed === true };
}
