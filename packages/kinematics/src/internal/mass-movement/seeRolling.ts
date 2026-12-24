import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieMotionInterval, IAutoMovieResolvedPose, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import type { IRollingPair } from "../surface-rolling/IRollingPair";
import { placeFixed } from "../surface-rolling/placeFixed";
import { touchRound } from "../surface-rolling/touchRound";
import type { IMovementSource } from "./IMovementSource";

/** Where a round side touches a flat one at a second, in world axes. */
interface ISeen {
  /** From the flat side toward the round one. */
  readonly up: Vector;

  /** Metres from the point about which the round side turns down to the flat one. */
  readonly radius: number;

  /** How fast the round side passes the flat one there, metres per second along the plane. */
  readonly slip: Vector;
}

/** See a round side over its flat one at a second of a stretch, or nothing where one of both has no place. */
export function seeRolling({ staging, pieces }: IMovementSource, pair: IRollingPair, stretch: IAutoMovieMotionInterval, second: number): ISeen | null {
  const side: AutoMovieCompilerSide = second < stretch.end ? "right" : "left";
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  const around: IPlaceState | string = placeFixed(staging, pieces, pair.flat, second, side, seen);
  if (typeof around === "string") return null;
  const there: IPlaceState | string = placeFixed(staging, pieces, pair.round, second, side, seen);
  if (typeof there === "string") return null;
  const state: IPlaceState = placeSeenFrom(around, there);
  const { arm }: { readonly arm: Vector } = touchRound(pair, state);
  const { linear, angular } = state.velocity;
  const { x, z }: Vector = V.add(linear, V.cross(V.scale(angular, AutoMovieGeometryMath.radians(1)), arm));
  const leave = (way: Vector): Vector => Q.rotateVector(around.at.rotation, way);
  return { up: leave({ x: 0, y: 1, z: 0 }), radius: -arm.y, slip: leave({ x, y: 0, z }) };
}
