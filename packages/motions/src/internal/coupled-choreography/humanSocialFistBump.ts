import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { playHighFive } from "../partner-contact/playHighFive";

/** A fist bump, one role of it; a friendly greeting between peers. */
export function humanSocialFistBump(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["fistBump"]
  >,
): ReturnType<typeof playHighFive> {
  return playHighFive(
    { ...context, params: { ...context.params, kind: "fist" } },
    "fistBump",
  );
}
