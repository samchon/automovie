import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planGlances } from "./planGlances";

/** Check each turn's start when planning its gaze layers. */
export function prepareHumanGlances(
  props: IAutoMovieMotionHumanLook.IGlances,
): IAutoMovieMotionHumanGaze.ILayer[] {
  return planGlances({
    ...props,
    partner: (turn: IAutoMovieMotionHumanConversation.ITurn): string => {
      AutoMovieMotionHumanRefusal.Bound.least(
        "turns.start",
        turn.start,
        0,
        "s",
      );
      return props.partner(turn);
    },
  });
}
