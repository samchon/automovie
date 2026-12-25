import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const [x, y, z] = [0, 1, 2].map(
    (axis) => out[axis]! + places[7 * from + axis]! - places[7 * into + axis]!,
  ) as [number, number, number];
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
