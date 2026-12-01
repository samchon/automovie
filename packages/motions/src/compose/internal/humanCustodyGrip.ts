import type { AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/*
 * The grip window that keeps a prop in a hand between two shares of the
 * action, as the performance attaches a held prop to its hand.
 */
export function humanCustodyGrip(
  side: AutoMovieHumanSide,
  prop: string,
  from: number,
  to: number,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: `${side}Hand`,
    kind: "grip",
    from,
    to,
    support: { kind: "prop", subject: prop },
  };
}
