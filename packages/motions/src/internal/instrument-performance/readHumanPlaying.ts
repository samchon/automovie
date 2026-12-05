import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

/**
 * The playing a chain put in an intent (`AutoMovieMotionHumanChainCore.play`).
 */
export function readHumanPlaying(
  intent: IAutoMovieIntent,
): IAutoMovieMotionHumanPlaying {
  return intent.parameters!.playing as IAutoMovieMotionHumanPlaying;
}
