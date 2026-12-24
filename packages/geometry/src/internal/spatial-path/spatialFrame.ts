import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aimPlane } from "../rotation/aimPlane";
import * as Q from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import * as V from "../vectors/vector3";
import type { IArcCell } from "./IArcCell";
import type { ISpatialPathTable } from "./ISpatialPathTable";
import { spanDerivative } from "./spanDerivative";
import { spanPoint } from "./spanPoint";

/** Read a transported frame from the same metric table used by motion and track tessellation. */
export function spatialFrame(
  { cells, length, closed, closure }: ISpatialPathTable, distance: number,
): IAutoMovieRigidTransform {
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const d: number = closed && distance >= length
    ? 0
    : Math.max(0, Math.min(length, distance));
  let left: number = 0;
  let right: number = cells.length - 1;
  while (left < right) {
    const middle: number = Math.floor((left + right) / 2);
    if (d < cells[middle]!.end) right = middle;
    else left = middle + 1;
  }
  const cell: IArcCell = cells[left]!;
  const { span, low, high, start, end } = cell;
  const t: number = d === end
    ? high
    : low + (high - low) * ((d - start) / (end - start));
  const z: IAutoMovieVector3 = V.normalize(spanDerivative(span, t));
  const y: IAutoMovieVector3 = Q.rotateVector(
    shortestArcBetween(cell.tangent, z),
    cell.normal,
  );
  const bank: number = (1 - t) * span.tilt + t * span.endTilt;
  return {
    position: spanPoint(span, t),
    rotation: aimPlane(
      forward,
      up,
      z,
      y,
      bank * Q.DEG2RAD + closure * (d / length),
    ),
  };
}
