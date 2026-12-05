import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";
import { HUMAN_TOUCH_PARTNER_DANCE_HOLD } from "../../internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_PARTNER_DANCE_HOLD";

/**
 * The follower's hold of a walking partner dance once both stand: her left
 * palm laid on the leader and held 1.5 s. The composition gives the leader's
 * region (his near shoulder at her left in a promenade). A hold kept while
 * walking is coupled travel, not staged here: a speed-matching follower lags
 * while the leader walks.
 */
export function humanPartnerDanceHold(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["danceHold"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanTouch.touch({
    ...context,
    params: { ...context.params, ...HUMAN_TOUCH_PARTNER_DANCE_HOLD },
  });
}
