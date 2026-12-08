import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { turnMotionTrajectoryQuaternion } from "../../internal/motion-trajectory/rotation/turnMotionTrajectoryQuaternion";

/**
 * Own only completed numeric data; endpoint holds and zero rotations still
 * copy.
 */
export function prepareAirborneInvariantFlight(
  t0: number,
  t1: number,
  h: number,
  initial: IAutoMovieQuaternion,
  rate: IAutoMovieVector3,
  directions: readonly IAutoMovieVector3[],
): IAutoMovieIntegrateAirborneRotation.IFlight {
  const q0: IAutoMovieQuaternion = {
    x: initial.x,
    y: initial.y,
    z: initial.z,
    w: initial.w,
  };
  const w: IAutoMovieVector3 = { x: rate.x, y: rate.y, z: rate.z };
  const tangents: IAutoMovieVector3[] = directions.map(
    (value: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: value.x,
      y: value.y,
      z: value.z,
    }),
  );
  return {
    start: t0,
    end: t1,
    h,
    knots: 2,
    orientation: (t: number): IAutoMovieQuaternion => {
      const span: number = Math.max(t0, Math.min(t1, t)) - t0;
      const result: IAutoMovieQuaternion = turnMotionTrajectoryQuaternion(q0, {
        x: span * w.x,
        y: span * w.y,
        z: span * w.z,
      })!;
      return { x: result.x, y: result.y, z: result.z, w: result.w };
    },
    variations: (t: number): readonly IAutoMovieVector3[] => {
      const span: number = Math.max(t0, Math.min(t1, t)) - t0;
      if (span === 0)
        return tangents.map((): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 }));
      return tangents.map(
        (value: IAutoMovieVector3): IAutoMovieVector3 => ({
          x: span * value.x,
          y: span * value.y,
          z: span * value.z,
        }),
      );
    },
  };
}
