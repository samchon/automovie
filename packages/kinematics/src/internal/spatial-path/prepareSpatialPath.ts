import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionSpatialPath, IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieKinematicsPath } from "../../kinematics/IAutoMovieKinematicsPath";
import { aimLimbPlane } from "../limb-ik/aimLimbPlane";
import type { IArcCell } from "./IArcCell";
import type { IPathSpan } from "./IPathSpan";
import { arcParameters } from "./arcParameters";
import { preparePathSpans } from "./preparePathSpans";
import { spanDerivative } from "./spanDerivative";
import { spanPoint } from "./spanPoint";

// three.js 7817146 src/extras/core/Curve.js:397-441. Transport the
// transverse direction by the shortest turn and distribute the closing
// adjustment by arc distance because the table is not uniformly spaced.
export function prepareSpatialPath(path: IAutoMovieMotionSpatialPath): IAutoMovieKinematicsPath | null {
  const spans: IPathSpan[] | null = preparePathSpans(path);
  if (!spans) return null;
  const cells: IArcCell[] = [];
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const initial: IAutoMovieVector3 = V.normalize(spans[0]!.linear);
  const right: IAutoMovieVector3 = V.cross(path.up ?? up, initial);
  if (!(V.length(right) > 0)) return null;
  const first: IAutoMovieVector3 = V.normalize(V.cross(initial, right));
  let normal: IAutoMovieVector3 = first;
  let tangent: IAutoMovieVector3 = initial;
  let length: number = 0;
  for (const span of spans) {
    const knots: readonly number[] | null = arcParameters(span);
    if (!knots) return null;
    let previous: IAutoMovieVector3 = span.a;
    for (let i: number = 1; i < knots.length; i++) {
      const low: number = knots[i - 1]!;
      const high: number = knots[i]!;
      const direction: IAutoMovieVector3 = V.normalize(spanDerivative(span, low));
      if (!(V.length(direction) > 0)) return null;
      normal = Q.rotateVector(R.shortestArcBetween(tangent, direction), normal);
      tangent = direction;
      const next: IAutoMovieVector3 = spanPoint(span, high);
      const end: number = length + V.distance(previous, next);
      if (!(end > length && Number.isFinite(end))) return null;
      cells.push({ span, start: length, end, low, high, tangent, normal });
      length = end;
      previous = next;
    }
  }
  const last: IAutoMovieVector3 = Q.rotateVector(R.shortestArcBetween(tangent, initial), normal);
  const closure: number = path.closed
    ? Math.atan2(V.dot(initial, V.cross(last, first)), V.dot(last, first)) : 0;
  const closed: boolean = path.closed === true;
  function at(distance: number): IAutoMovieRigidTransform {
    const d: number = closed && distance >= length ? 0 : Math.max(0, Math.min(length, distance));
    let left: number = 0;
    let right: number = cells.length - 1;
    while (left < right) {
      const middle: number = Math.floor((left + right) / 2);
      if (d < cells[middle]!.end) right = middle;
      else left = middle + 1;
    }
    const cell: IArcCell = cells[left]!;
    const { span, low, high, start, end } = cell;
    const t: number = d === end ? high : low + (high - low) * ((d - start) / (end - start));
    const z: IAutoMovieVector3 = V.normalize(spanDerivative(span, t));
    const y: IAutoMovieVector3 = Q.rotateVector(R.shortestArcBetween(cell.tangent, z), cell.normal);
    const bank: number = (1 - t) * span.tilt + t * span.endTilt;
    return {
      position: spanPoint(span, t),
      rotation: aimLimbPlane(forward, up, z, y, bank * Q.DEG2RAD + closure * (d / length)),
    };
  }
  return { length, at };
}
