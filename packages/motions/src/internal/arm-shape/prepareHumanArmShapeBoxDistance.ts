import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmShapeBoxExtrema as extrema } from "../../internal/arm-shape/humanArmShapeBoxExtrema";

/**
 * The signed distance to the box enclosing the hull in its local frame. Inside
 * the box, the bound is the negative distance to the nearest face. A non-hull
 * yields negative infinity so the exact shape query stays eligible.
 *
 * The point is carried into the shape's frame through the segment's pose and
 * the shape's own transform, as the exact distance carries it
 * (`physicalShapeSegmentDistance`), and the box is the hull points' least and
 * greatest coordinates on each of the frame's axes, a constant of the hull's
 * points.
 * Parameter shape: The placed shape.
 * Returns: The reader of a lower bound on signed clearance, metres, at a point,
 * world metres.
 */
export function prepareHumanArmShapeBoxDistance(
  shape: IAutoMovieMotionHumanArmGeometry.IShape,
): (p: IAutoMovieVector3) => number {
  const solid: IAutoMovieMotionHumanArmGeometry.IShape["shape"] = shape.shape;
  if (solid.kind !== "hull") return (): number => -Infinity;
  const box: Readonly<Float64Array> = shape.hullBox ?? extrema(solid.points);
  const { position, rotation }: IAutoMovieMotionHumanArmGeometry.IShape["pose"] =
    shape.pose;
  const t: IAutoMovieMotionHumanArmGeometry.IShape["shape"]["transform"] =
    solid.transform;
  return (p: IAutoMovieVector3): number => {
    // The point in the segment's frame, then in the shape's.
    const segment: IAutoMovieVector3 = unturn(
      rotation,
      p.x - position.x,
      p.y - position.y,
      p.z - position.z,
    );
    const local: IAutoMovieVector3 = unturn(
      t.rotation,
      segment.x - t.position.x,
      segment.y - t.position.y,
      segment.z - t.position.z,
    );
    const dx: number = Math.max(box[0]! - local.x, local.x - box[3]!);
    const dy: number = Math.max(box[1]! - local.y, local.y - box[4]!);
    const dz: number = Math.max(box[2]! - local.z, local.z - box[5]!);
    const face: number = Math.max(dx, dy, dz);
    if (face <= 0) return face - ROUNDING;
    const x: number = Math.max(0, dx);
    const y: number = Math.max(0, dy);
    const z: number = Math.max(0, dz);
    return Math.sqrt(x * x + y * y + z * z) - ROUNDING;
  };
}

/**
 * The record of `IUnturnQ`'s site.
 */
type IUnturnQ = { x: number; y: number; z: number; w: number };

/**
 * A vector turned by the inverse of a unit rotation: the rotation's conjugate
 * applied.
 */
function unturn(
  q: IUnturnQ,
  vx: number,
  vy: number,
  vz: number,
): IAutoMovieVector3 {
  const qx: number = -q.x;
  const qy: number = -q.y;
  const qz: number = -q.z;
  const tx: number = 2 * (qy * vz - qz * vy);
  const ty: number = 2 * (qz * vx - qx * vz);
  const tz: number = 2 * (qx * vy - qy * vx);
  return {
    x: vx + q.w * tx + (qy * tz - qz * ty),
    y: vy + q.w * ty + (qz * tx - qx * tz),
    z: vz + q.w * tz + (qx * ty - qy * tx),
  };
}

/**
 * Metres taken off the box's distance: far more than the rounding of two
 * rotations and three differences of points a few metres from the origin (about
 * 1e-15 m).
 */
const ROUNDING: number = 1e-12;
