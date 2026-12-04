import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlayground,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { HumanRoundaboutPush } from "../../../carrier/internal/HumanRoundaboutPush";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/*
 * Run alongside a roundabout with a hand on its moving grab bar.
 */
export function humanSurfaceRoundaboutPush(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlayground.IRoundaboutPushParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...HumanRoundaboutPush(context),
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
  });
}
