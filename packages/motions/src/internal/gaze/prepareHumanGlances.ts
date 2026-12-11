import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

import { planGlances } from "./planGlances";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Check each turn's start when planning its gaze layers. */
export function prepareHumanGlances(
  props: IAutoMovieMotionHumanLook.IGlances,
): IAutoMovieMotionHumanGaze.ILayer[] {
  return planGlances({
    ...props,
    partner: (turn: IAutoMovieMotionHumanConversation.ITurn): string => {
      HumanMotionBound.least(
        "turns.start",
        turn.start,
        0,
        "s",
      );
      return props.partner(turn);
    },
  });
}
