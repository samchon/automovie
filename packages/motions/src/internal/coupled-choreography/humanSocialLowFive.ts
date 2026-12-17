import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { playHighFive } from "../partner-contact/playHighFive";

/** A low five, one role of it; a low-key greeting, a child's game. */
export function humanSocialLowFive(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["lowFive"]
  >,
): ReturnType<typeof playHighFive> {
  return playHighFive(
    { ...context, params: { ...context.params, kind: "low" } },
    "lowFive",
  );
}
