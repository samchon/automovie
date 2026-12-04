import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";
import { KNEEL_PHASE_SECONDS } from "./KNEEL_PHASE_SECONDS";
import {
  WALK_ROOT_REFERENCE_HIP,
} from "../../../compose/locomotion/WALK_ROOT_REFERENCE_HIP";
import { motionManner } from "../../../compose/internal/motionManner";

/** Measure the descent in seconds and the knee landings as shares of it. */
export function measureBaseKneel(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureKneel,
): IAutoMovieMotionHumanBase.IKneelMeasure {
  const first: number = KNEEL_PHASE_SECONDS.step + KNEEL_PHASE_SECONDS.lower;
  const duration: number = first + (props.knees === "both" ? KNEEL_PHASE_SECONDS.second : 0);
  const scale: number =
    Math.sqrt(context.body.measure.hipHeight / WALK_ROOT_REFERENCE_HIP) *
    motionManner(context, props.manner).tempo;
  return { descent: duration * scale, contact: first / duration, second: 1 };
}
