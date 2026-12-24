import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICurveStretch } from "./ICurveStretch";
import { curveStretch } from "./curveStretch";

/**
 * The cubics of a root's place and attitude over an interval, or why there are none.
 *
 * A fixed body without curves stands where it began.
 */
export function rootStretch(
  { bodies }: IAutoMovieResolvedStaging,
  pieces: IAutoMovieResolvedPieces | undefined,
  number: number,
  interval: IAutoMovieMotionInterval,
): { readonly place: ICurveStretch; readonly attitude: ICurveStretch } | string {
  const { id, fixed, start } = bodies[number]!;
  const seconds: number = interval.end - interval.start;
  if (pieces !== undefined && pieces.place !== null && pieces.attitude !== null) {
    const place: ICurveStretch | null = curveStretch(pieces.place, interval);
    const attitude: ICurveStretch | null = curveStretch(pieces.attitude, interval);
    return place === null || attitude === null
      ? `The root of ${id} passes from one piece of its curve into the next one inside the interval.`
      : { place, attitude };
  }
  if (!fixed || start === null) return `Nothing states where the root of ${id} is in the interval.`;
  if (start.in.type !== "fixed" || start.in.body >= 0)
    return `The root of ${id} stands in a frame of another body at its begin, and its place in the world is not known here.`;
  const still = (values: readonly number[]): ICurveStretch => ({
    coefficients: Float64Array.from(values.flatMap((value: number): number[] => [value, 0, 0, 0])),
    seconds,
  });
  const { position, rotation } = start.in.transform;
  const place: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, start.place.position);
  const attitude: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(rotation, start.place.rotation);
  return {
    place: still([position.x + place.x, position.y + place.y, position.z + place.z]),
    attitude: still([attitude.x, attitude.y, attitude.z, attitude.w]),
  };
}
