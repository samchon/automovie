import type { AutoMovieHumanSide } from "@automovie/interface";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


/** A placed sole still needs clearance at a refinement probe. */
export class SwingClearanceRefusal {
  public constructor(
    public readonly side: AutoMovieHumanSide,
    public readonly time: number,
    deficit: number,
  ) {
    Object.assign(this, createHumanMotionAbort({
      kind: "reach",
      axis: "to",
      value: time,
      reason: `the displayed ${side} sole is ${(deficit * 1000).toFixed(1)} mm below its clearance at ${time.toFixed(3)} s`,
      fix: "use a lower obstacle or stand farther back before crossing it",
    }));
  }
}
