import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieIntent,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

/** Record a template for preparation without evaluating it. */
export function createHumanActionIntent<P extends object>(
  subject: string,
  playing: IAutoMovieMotionHumanPlaying<P>,
): IAutoMovieIntent {
  const capability: AutoMovieMotionHumanActionKey = playing.name;
  const anchor: string | undefined = playing.anchor;
  return {
    subject,
    capability,
    parameters: { playing },
    ...(anchor === undefined ? {} : { anchor }),
  };
}
