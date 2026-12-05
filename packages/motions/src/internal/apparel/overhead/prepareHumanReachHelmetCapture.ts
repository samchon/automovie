import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHelmetRoute } from "./IHelmetRoute";
import {
  prepareHumanHelmetRemovalRoute as prepareRoute,
} from "./prepareHumanHelmetRemovalRoute";

/** Bind the two-hand capture and admit the shell's full axial lift. */
export function prepareHumanReachHelmetCapture<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IOverHead<Instant>,
): IHelmetCapture {
  const capture: number = props.phases.time(props.times.placed);
  const lifted: number = props.phases.time(props.times.lifted);
  const carried: number = props.phases.time(props.times.release);
  if (capture <= 0 || lifted <= capture || carried < lifted || carried > props.phases.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: [capture, lifted, carried],
      reason: "helmet removal needs an approach, capture, and lift before the carry cue",
      fix: "order placed, lifted and release inside the action, with time for the approach and lift",
    });
  return { ...prepareRoute(context, props, capture), capture, lifted, carried };
}

interface IHelmetCapture extends IHelmetRoute {
  capture: number;
  lifted: number;
  carried: number;
}
