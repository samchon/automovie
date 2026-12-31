import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aimPlane } from "../rotation/aimPlane";
import * as Q from "../rotation/quaternion";
import type { IArcCell } from "./IArcCell";
import type { ISpatialPathTable } from "./ISpatialPathTable";
import { spanHeading } from "./spanHeading";
import { spanPoint } from "./spanPoint";
import { transportNormal } from "./transportNormal";

/**
 * Read a transported frame from the same metric table used by motion and track tessellation.
 *
 * @param coming Whether a corner is read as the path comes to it. Absent, as it leaves.
 */
export function spatialFrame(
  { cells, length, closed, closure }: ISpatialPathTable,
  distance: number,
  coming: boolean = false,
): IAutoMovieRigidTransform {
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const d: number = closed && !coming && distance >= length
    ? 0
    : Math.max(0, Math.min(length, distance));
  let left: number = 0;
  let right: number = cells.length - 1;
  while (left < right) {
    const middle: number = Math.floor((left + right) / 2);
    const { end } = cells[middle]!;
    if (d < end || (coming && d === end)) right = middle;
    else left = middle + 1;
  }
  const cell: IArcCell = cells[left]!;
  const { span, low, high, start, end } = cell;
  const share: number = d === end ? 1 : (d - start) / (end - start);
  const t: number = d === end ? high : low + (high - low) * share;
  const z: IAutoMovieVector3 = spanHeading(span, t);
  const y: IAutoMovieVector3 = transportNormal(cell.tangent, z, cell.normal);
  const bank: number = (1 - t) * span.tilt + t * span.endTilt;
  return {
    position: spanPoint(span, t),
    rotation: aimPlane(
      forward,
      up,
      z,
      y,
      bank * Q.DEG2RAD + closure * (d / length) + cell.twist * share,
    ),
  };
}
