import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ICurveStretch } from "./ICurveStretch";
import { curveStretch } from "./curveStretch";
import { standingFrame } from "./standingFrame";

/**
 * The cubics of a root's place and attitude over an interval, or why there are none.
 *
 * A fixed body without curves stands where it began.
 */
export function rootStretch(
  staging: IAutoMovieResolvedStaging,
  pieces: IAutoMovieResolvedPieces | undefined,
  body: number,
  interval: IAutoMovieMotionInterval,
): { readonly place: ICurveStretch; readonly attitude: ICurveStretch } | string {
  const { id } = staging.bodies[body]!;
  if (pieces !== undefined && pieces.place !== null && pieces.attitude !== null) {
    const place: ICurveStretch | null = curveStretch(pieces.place, interval);
    const attitude: ICurveStretch | null = curveStretch(
      pieces.attitude,
      interval,
    );
    return place === null || attitude === null
      ? `The root of ${id} passes from one piece of its curve into the next one inside the interval.`
      : { place, attitude };
  }
  const stands: IAutoMovieRigidTransform | null = standingFrame(staging, {
    type: "fixed",
    body,
    link: 0,
    site: -1,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  });
  if (stands === null)
    return `Nothing states where the root of ${id} is in the interval.`;
  const still = (values: readonly number[]): ICurveStretch => ({
    coefficients: Float64Array.from(
      values.flatMap((value: number): number[] => [value, 0, 0, 0]),
    ),
    seconds: interval.end - interval.start,
  });
  const { position, rotation } = stands;
  return {
    place: still([position.x, position.y, position.z]),
    attitude: still([rotation.x, rotation.y, rotation.z, rotation.w]),
  };
}
