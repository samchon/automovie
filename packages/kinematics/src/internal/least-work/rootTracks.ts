import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IBaseTrack } from "./IBaseTrack";
import type { IBodyBases } from "./IBodyBases";
import type { IPlaceState } from "./IPlaceState";

/** Give the place and the attitude of a root with the state in which it begins, in the axes in which it is laid. */
export function rootTracks(
  staging: IAutoMovieResolvedStaging,
  body: number,
  life: IAutoMovieMotionInterval,
  { at: { position, rotation }, velocity }: IPlaceState,
  { place, attitude }: IBodyBases,
): readonly [IBaseTrack, IBaseTrack] {
  const { id, start } = staging.bodies[body]!;
  const { distance, angle, time } = staging.staging.tolerance;
  // The four numbers change by half of the turning speed times themselves.
  const half: number = AutoMovieGeometryMath.radians(1) / 2;
  const turning = AutoMovieGeometryQuaternion.multiply({ ...AutoMovieGeometryVector3.scale(velocity.angular, half), w: 0 }, rotation);
  return [
    {
      name: `the place of ${id}`,
      kind: "place",
      life,
      value: [position.x, position.y, position.z],
      rate: [velocity.linear.x, velocity.linear.y, velocity.linear.z],
      open: start?.velocity?.linear === undefined,
      limits: { speed: null, acceleration: null },
      tolerance: distance,
      time,
      uses: place,
    },
    {
      name: `the attitude of ${id}`,
      kind: "attitude",
      life,
      value: [rotation.x, rotation.y, rotation.z, rotation.w],
      rate: [turning.x, turning.y, turning.z, turning.w],
      open: start?.velocity?.angular === undefined,
      limits: { speed: null, acceleration: null },
      // The four numbers of two attitudes are half of the angle between them apart.
      tolerance: half * angle,
      time,
      uses: attitude,
    },
  ];
}
