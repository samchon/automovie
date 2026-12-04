import { HUMAN_TOUCH_FLICK_SECONDS } from "../touch-contact/HUMAN_TOUCH_FLICK_SECONDS";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { MOTION_MANNER_PRESETS } from "../../compose/internal/MOTION_MANNER_PRESETS";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";


/*
 * A light, quick flick of the fingertips on the partner, as brushing lint off
 * a shoulder (Laban's flick: light, sudden, indirect); the composition gives
 * the region. One stroke lasting a flick's 0.151 s, a proxy from a flick
 * gesture's duration (`touch.FLICK`, Moyle and Cockburn 2003), sped further
 * by the flick manner; brushing lint off, dismissing.
 */
export function humanSocialFlickOff(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["flickOff"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanTouch.touch(
    {
      ...context,
      params: {
        ...context.params,
        effector: "fingertips",
        kind: "stroke",
        manner: MOTION_MANNER_PRESETS.flick,
      },
    },
    HUMAN_TOUCH_FLICK_SECONDS,
  );
}
