import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IBaseTrack } from "./IBaseTrack";
import type { IBodyBases } from "./IBodyBases";
import type { IPlaceState } from "./IPlaceState";

/**
 * Give the place and the attitude of a root with the state in which it begins, in the axes in
 * which it is laid.
 *
 * @param begins That state, or `null` when nobody states it.
 * @param instants Seconds at which every fit reads its law.
 */
export function rootTracks(
  staging: IAutoMovieResolvedStaging,
  body: number,
  life: IAutoMovieMotionInterval,
  begins: IPlaceState | null,
  { place, attitude }: IBodyBases,
  instants: readonly number[] = [],
): readonly [IBaseTrack, IBaseTrack] {
  const { id, start } = staging.bodies[body]!;
  const { distance, angle, time } = staging.staging.tolerance;
  // The four numbers change by half of the turning speed times themselves.
  const half: number = AutoMovieGeometryMath.radians(1) / 2;
  const { position, rotation }: Partial<IPlaceState["at"]> = begins?.at ?? {};
  const linear = begins?.velocity.linear;
  const turning = begins &&
    AutoMovieGeometryQuaternion.multiply({ ...AutoMovieGeometryVector3.scale(begins.velocity.angular, half), w: 0 }, begins.at.rotation);
  return [
    {
      name: `the place of ${id}`,
      kind: "place",
      life,
      value: position ? [position.x, position.y, position.z] : null,
      rate: linear ? [linear.x, linear.y, linear.z] : null,
      open: start?.velocity?.linear === undefined,
      limits: { speed: null, acceleration: null },
      tolerance: distance,
      time,
      instants,
      uses: place,
    },
    {
      name: `the attitude of ${id}`,
      kind: "attitude",
      life,
      value: rotation ? [rotation.x, rotation.y, rotation.z, rotation.w] : null,
      rate: turning ? [turning.x, turning.y, turning.z, turning.w] : null,
      open: start?.velocity?.angular === undefined,
      limits: { speed: null, acceleration: null },
      // The four numbers of two attitudes are half of the angle between them apart.
      tolerance: half * angle,
      time,
      instants,
      uses: attitude,
    },
  ];
}
