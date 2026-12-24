import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import { directSlip } from "../motion-measuring/directSlip";
import { touchSurface } from "../motion-measuring/touchSurface";
import type { IRollingPair } from "./IRollingPair";

const UPWARD: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Where a round side touches a flat one, in the axes of the flat one. */
interface ITouch {
  /** From the point about which the round side turns to where it touches, metres. */
  readonly arm: IAutoMovieVector3;

  /** Unit axis about which its site rolls, or `null`. */
  readonly axis: IAutoMovieVector3 | null;

  /** Turns a speed there into `x` and `z` of the relation. */
  readonly along: (speed: IAutoMovieVector3) => readonly [x: number, z: number];

  /** How fast its own point there passes the flat side, `x` and `z` of the relation, metres per second. */
  readonly passes: readonly [x: number, z: number];
}

/**
 * Find where a round side touches the flat one from which it is seen, and how fast it slips
 * there.
 *
 * With the arm `d` from the frame to the point of touch, the body's own point there passes
 * the plane at `v + w x d`.
 */
export function touchRound({ surface: { points, disc, radius, rolls }, first }: Pick<IRollingPair, "surface" | "first">, { at: { rotation }, velocity }: IPlaceState): ITouch {
  const { add, addScaled, cross, scale } = AutoMovieGeometryVector3;
  const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const back: IAutoMovieQuaternion = inverse(rotation);
  const arm: IAutoMovieVector3 = addScaled(rotateVector(rotation, touchSurface({ points, disc }, rotateVector(back, UPWARD))), UPWARD, -radius);
  const axis: IAutoMovieVector3 | null = rolls && rotateVector(rotation, rolls);
  const along = ({ x, z }: IAutoMovieVector3): readonly [x: number, z: number] => directSlip([x, z], axis, first);
  return { arm, axis, along, passes: along(add(velocity.linear, cross(scale(velocity.angular, AutoMovieGeometryMath.radians(1)), arm))) };
}
