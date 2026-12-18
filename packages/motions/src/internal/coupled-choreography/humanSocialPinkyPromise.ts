import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { playHighFive } from "../partner-contact/playHighFive";

/**
 * A pinky promise, one role of it: the hands meet as fists do, and the little
 * fingers are not hooked; a promise between friends.
 */
export function humanSocialPinkyPromise(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["pinkyPromise"]
  >,
): ReturnType<typeof playHighFive> {
  return playHighFive(
    { ...context, params: { ...context.params, kind: "fist" } },
    "pinkyPromise",
  );
}
