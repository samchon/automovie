import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/** Express the command's contact window in action shares. */
export function footCommandContact(
  side: AutoMovieHumanSide,
  support: IAutoMovieMotionHumanContactWindow.ISupport,
  kind: "plant" | "bear",
  socket: IAutoMovieMotionHumanContactWindow.Socket,
  start: number,
  end: number,
  duration: number,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: `${side}Foot`,
    support,
    kind,
    socket,
    start: start / duration,
    end: end / duration,
  };
}
