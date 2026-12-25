import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPose,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import type { IRollingPair } from "../surface-rolling/IRollingPair";
import { placeFixed } from "../surface-rolling/placeFixed";
import { touchRound } from "../surface-rolling/touchRound";
import type { IMovementSource } from "./IMovementSource";

/** See a round side over the lower one at a second of a stretch, or nothing where one of both has no place. */
export function seeRolling(
  { staging, pieces }: IMovementSource,
  pair: IRollingPair,
  stretch: IAutoMovieMotionInterval,
  second: number,
): ISeen | null {
  const side: AutoMovieCompilerSide = second < stretch.end ? "right" : "left";
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  const around: IPlaceState | string = placeFixed(
    staging,
    pieces,
    pair.flat,
    second,
    side,
    seen,
  );
  if (typeof around === "string") return null;
  const there: IPlaceState | string = placeFixed(
    staging,
    pieces,
    pair.round,
    second,
    side,
    seen,
  );
  if (typeof there === "string") return null;
  const state: IPlaceState = placeSeenFrom(around, there);
  const { arm, up }: { readonly arm: Vector; readonly up: Vector } = touchRound(
    pair,
    state,
  );
  const { linear, angular } = state.velocity;
  const passed: Vector = V.add(
    linear,
    V.cross(V.scale(angular, AutoMovieGeometryMath.radians(1)), arm),
  );
  const leave = (way: Vector): Vector => Q.rotateVector(
    around.at.rotation,
    way,
  );
  return {
    up: leave(up),
    radius: -V.dot(arm, up),
    slip: leave(V.addScaled(passed, up, -V.dot(passed, up))),
  };
}

/** Where a round side touches the one under it at a second, in world axes. */
interface ISeen {
  /** From the lower side toward the round one. */
  readonly up: Vector;

  /** Metres from the point about which the round side turns down to the lower one. */
  readonly radius: number;

  /** How fast the round side passes the lower one there, metres per second along the plane that touches both. */
  readonly slip: Vector;
}
