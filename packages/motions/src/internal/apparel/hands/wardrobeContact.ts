
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * Construct a declared grip that takes custody at closure, or steadies the
 * receiver.
 */
export function wardrobeContact(
  prop: string,
  side: AutoMovieHumanSide,
  from: number,
  to: number,
  carries: boolean = true,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: side === "left" ? "leftHand" : "rightHand",
    kind: "grip",
    support: { kind: "prop", subject: prop, carries },
    start: from,
    end: to,
  };
}
