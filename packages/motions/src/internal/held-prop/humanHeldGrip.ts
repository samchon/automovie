import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHeld,
} from "@automovie/interface";

/**
 * The grip window that keeps the prop in its hand through a whole action.
 * Parameter held: The held prop.
 * Returns: The contact window.
 */
export function humanHeldGrip(
  held: IAutoMovieMotionHumanHeld.IHeld,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: `${held.side}Hand`,
    kind: "grip",
    start: 0,
    end: 1,
    support: { kind: "prop", subject: held.prop },
  };
}
