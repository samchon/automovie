import type { AutoMovieHumanSide, IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * Both feet bearing, with one optionally set down anew by the support law.
 */
export function feet(
  step?: AutoMovieHumanSide,
): readonly IAutoMovieMotionHumanSupport.IContact[] {
  return ["left", "right"].map(
    (side: string): IAutoMovieMotionHumanSupport.IContact => ({
      part: side === "left" ? "leftFoot" : "rightFoot",
      kind: "bear",
      ...(side === step ? { step: true } : {}),
    }),
  );
}
