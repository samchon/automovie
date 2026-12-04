import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { pickUpPosture } from "../../handling/internal/pickUpPosture";

/*
 * Refuse a working point whose wrist lies beyond the arm.
 * Parameter context: The action's context.
 * Parameter side: The working hand.
 * Parameter points: The working point's targets, world metres.
 * Parameter lever: The working point from the wrist, world-turned, metres.
 * With the distance, when any wrist lies beyond the
 * straight arm.
 */
export function requireHeldStrokeReach(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  points: readonly IAutoMovieVector3[],
  lever: IAutoMovieVector3,
): void {
  if (points.length === 0) return;
  const check: (wrist: IAutoMovieVector3) => void =
    pickUpPosture.prepareReachable(context, side)(context.entry.posture);
  for (const point of points)
    check(AutoMovieEngineVector3.subtract(point, lever));
}
