import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** A placed sole still needs clearance at a refinement probe. */
export class SwingClearanceRefusal extends AutoMovieMotionHumanRefusal {
  public constructor(
    public readonly side: AutoMovieHumanSide,
    public readonly time: number,
    deficit: number,
  ) {
    super({
      kind: "reach",
      axis: "to",
      value: time,
      reason: `the displayed ${side} sole is ${(deficit * 1000).toFixed(1)} mm below its clearance at ${time.toFixed(3)} s`,
      fix: "use a lower obstacle or stand farther back before crossing it",
    });
  }
}
