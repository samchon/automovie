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
  const px: number = position.x;
  const py: number = position.y;
  const pz: number = position.z;
  const rqx: number = -rotation.x;
  const rqy: number = -rotation.y;
  const rqz: number = -rotation.z;
  const rqw: number = rotation.w;
  const tpx: number = t.position.x;
  const tpy: number = t.position.y;
  const tpz: number = t.position.z;
  const tqx: number = -t.rotation.x;
  const tqy: number = -t.rotation.y;
  const tqz: number = -t.rotation.z;
  const tqw: number = t.rotation.w;
  const b0: number = box[0]!;
  const b1: number = box[1]!;
  const b2: number = box[2]!;
  const b3: number = box[3]!;
  const b4: number = box[4]!;
  const b5: number = box[5]!;
  return (p: IAutoMovieVector3): number => {
    // The point in the segment's frame, then in the shape's.
    const svx: number = p.x - px;
    const svy: number = p.y - py;
    const svz: number = p.z - pz;
    const stx: number = 2 * (rqy * svz - rqz * svy);
    const sty: number = 2 * (rqz * svx - rqx * svz);
    const stz: number = 2 * (rqx * svy - rqy * svx);
    const lvx: number = svx + rqw * stx + (rqy * stz - rqz * sty) - tpx;
    const lvy: number = svy + rqw * sty + (rqz * stx - rqx * stz) - tpy;
    const lvz: number = svz + rqw * stz + (rqx * sty - rqy * stx) - tpz;
    const ltx: number = 2 * (tqy * lvz - tqz * lvy);
    const lty: number = 2 * (tqz * lvx - tqx * lvz);
    const ltz: number = 2 * (tqx * lvy - tqy * lvx);
    const lx: number = lvx + tqw * ltx + (tqy * ltz - tqz * lty);
    const ly: number = lvy + tqw * lty + (tqz * ltx - tqx * ltz);
    const lz: number = lvz + tqw * ltz + (tqx * lty - tqy * ltx);
    const dx: number = Math.max(b0 - lx, lx - b3);
    const dy: number = Math.max(b1 - ly, ly - b4);
    const dz: number = Math.max(b2 - lz, lz - b5);
    const face: number = Math.max(dx, dy, dz);
    if (face <= 0) return face - ROUNDING;
    const x: number = Math.max(0, dx);
    const y: number = Math.max(0, dy);
    const z: number = Math.max(0, dz);
    return Math.sqrt(x * x + y * y + z * z) - ROUNDING;
  };
}

/**
 * Metres taken off the box's distance: far more than the rounding of two
 * rotations and three differences of points a few metres from the origin (about
 * 1e-15 m).
 */
const ROUNDING: number = 1e-12;
