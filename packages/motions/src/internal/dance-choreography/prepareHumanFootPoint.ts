import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootOffsetBody } from "../foot-support/IHumanFootOffsetBody";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";

/**
 * Prepare a sole point whose body, socket and toe flexion remain fixed.
 * Parameter body: The socket's body.
 * Parameter side: The foot.
 * Parameter point: The socket to place.
 * Returns: The stage of the toe flexion, degrees, zero when absent. Its reader
 * of foot placement yields the same world point as `point`.
 */
export function prepareHumanFootPoint(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  point: PrepareHumanFootPointPoint,
): (
  toes?: number,
) => (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3 {
  const offset = prepareHumanFootOffset(body, side, point);
  return (toes: number = 0) => {
    const local: IAutoMovieVector3 = offset(toes);
    return (foot: IAutoMovieMotionHumanFoot.IPlacement): IAutoMovieVector3 =>
      pointAt(local, foot);
  };
}

type PrepareHumanFootPointPoint = "heel" | "ball" | "toe" | "sole" | "mtp";

/**
 * The common ankle translation and rigid rotation of a prepared local socket.
 */
function pointAt(
  local: IAutoMovieVector3,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    foot.ankle,
    AutoMovieEngineQuaternion.rotateVector(foot.rotation, local),
  );
}
