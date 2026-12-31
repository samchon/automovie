import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Compensated `(a - b) + c` so equal large link origins cancel before adding local offset `c`. */
function diffSum(a: number, b: number, c: number): number {
  const d: number = a - b;
  const v: number = d - a;
  const e: number = a - (d - v) - (b + v);
  const s: number = d + c;
  const w: number = s - d;
  const e2: number = d - (s - w) + (c - w);
  return s + (e + e2);
}

/**
 * Carry a point of one link into the frame of another one, and there into a frame that
 * is fixed in it.
 *
 * @param places Seven numbers for each link: its place, then its unit quaternion.
 */
export function carryIntoLink(
  places: Float64Array,
  from: number,
  point: IAutoMovieVector3,
  into: number,
  { position, rotation }: IAutoMovieRigidTransform,
): Float64Array {
  const out: Float64Array = new Float64Array(3);
  const { turnVector } = AutoMovieGeometryRotationVectorOperations;
  turnVector(places, 7 * from + 3, point.x, point.y, point.z, out, 0);
  // Subtract origins before adding the rotated local point so large common translations
  // (e.g. 2^54) cancel cleanly instead of absorbing small local offsets.
  const x: number = diffSum(places[7 * from]!, places[7 * into]!, out[0]!);
  const y: number = diffSum(places[7 * from + 1]!, places[7 * into + 1]!, out[1]!);
  const z: number = diffSum(places[7 * from + 2]!, places[7 * into + 2]!, out[2]!);
  const back: Float64Array = Float64Array.of(
    -places[7 * into + 3]!,
    -places[7 * into + 4]!,
    -places[7 * into + 5]!,
    places[7 * into + 6]!,
  );
  turnVector(back, 0, x, y, z, out, 0);
  turnVector(
    Float64Array.of(-rotation.x, -rotation.y, -rotation.z, rotation.w),
    0,
    out[0]! - position.x,
    out[1]! - position.y,
    out[2]! - position.z,
    out,
    0,
  );
  return out;
}
