import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTouchPathElbowOf } from "./humanTouchPathElbowOf";

/*
 * The direction a hand that continues its forearm onto a place points: from
 * the elbow to the place, as a saluting hand runs straight from the forearm
 * to the brow. Unlike `lay`, the direction is not laid across the region; the
 * hand meets the place end on.
 * Parameter body: The body.
 * Parameter posture: The posture so far.
 * Parameter side: The hand.
 * Parameter point: The place, world.
 * Parameter elbow: Where the elbow is read: hanging (`natural`) or `level` with
 * the shoulder; hanging when absent.
 * Parameter from: The elbow's place, world, when it has been solved; read from
 * the body's measures when absent.
 * Returns: The unit direction; straight up when the place is on the elbow.
 */
export function humanTouchPathReach(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
  elbow: "natural" | "level" = "natural",
  from?: IAutoMovieVector3,
): IAutoMovieVector3 {
  const way: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    from ?? humanTouchPathElbowOf(body, posture, side, elbow),
  );
  return AutoMovieEngineVector3.length(way) > 1e-9
    ? AutoMovieEngineVector3.normalize(way)
    : { x: 0, y: 1, z: 0 };
}
