import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * Whether a window is the bearing palm's on the named prop.
 */
export function prepareBears(
  hand: AutoMovieHumanSide,
  subject: string,
): (window: IAutoMovieMotionHumanContactWindow) => boolean {
  const part: IAutoMovieMotionHumanContactWindow["part"] = `${hand}Hand`;
  return (window: IAutoMovieMotionHumanContactWindow): boolean =>
    window.part === part &&
    window.support.kind === "prop" &&
    window.support.subject === subject;
}
