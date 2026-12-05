import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlayground,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { HumanRoundaboutPush } from "../../carrier-rotation/HumanRoundaboutPush";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Run alongside a roundabout with a hand on its moving grab bar.
 */
export function humanSurfaceRoundaboutPush(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlayground.IRoundaboutPushParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...HumanRoundaboutPush(context),
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
  });
}
