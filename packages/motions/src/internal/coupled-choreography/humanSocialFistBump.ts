import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";

/**
 * A fist bump, one role of it. The fists stay together 0.1 s, then return in
 * the reach's time (`highFive.REBOUND`, provisional); a friendly greeting
 * between peers.
 */
export function humanSocialFistBump(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["fistBump"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanTouch.highFive({
    ...context,
    params: { ...context.params, kind: "fist" },
  });
}
