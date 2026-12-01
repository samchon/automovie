import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
} from "@automovie/interface";
import { humanStrokeFramed } from "./humanStrokeFramed";

/*
 * An effector's frame target: a held prop's site as an offset on the held
 * prop, a hand surface's socket.
 */
export function humanStrokeTarget(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionFrameTarget {
  return humanStrokeFramed(context, effector);
}
