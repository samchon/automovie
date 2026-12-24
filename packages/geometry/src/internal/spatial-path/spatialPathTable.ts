import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as Q from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import * as V from "../vectors/vector3";
import type { IArcCell } from "./IArcCell";
import type { IPathSpan } from "./IPathSpan";
import type { ISpatialPathTable } from "./ISpatialPathTable";
import { arcParameters } from "./arcParameters";
import { pathUp } from "./pathUp";
import { preparePathSpans } from "./preparePathSpans";
import { spanDerivative } from "./spanDerivative";
import { spanPoint } from "./spanPoint";

// three.js 7817146 src/extras/core/Curve.js:397-441. Transport the
// transverse direction by the shortest turn and distribute the closing
// adjustment by arc distance because the table is not uniformly spaced.
export function spatialPathTable(
  path: IAutoMovieMotionSpatialPath,
): ISpatialPathTable | null {
  const spans: IPathSpan[] | null = preparePathSpans(path);
  if (!spans) return null;
  const cells: IArcCell[] = [];
  const ends: number[] = [];
  const initial: IAutoMovieVector3 = V.normalize(spans[0]!.linear);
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
      const direction: IAutoMovieVector3 = V.normalize(
        spanDerivative(span, low),
      );
      if (V.length(direction) <= 0) return null;
      normal = Q.rotateVector(shortestArcBetween(tangent, direction), normal);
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
  const last: IAutoMovieVector3 = Q.rotateVector(
    shortestArcBetween(tangent, initial),
    normal,
  );
  const closure: number = path.closed
    ? Math.atan2(V.dot(initial, V.cross(last, first)), V.dot(last, first))
    : 0;
  return { cells, length, closure, ends, closed: path.closed === true };
}
