import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { KissPhase } from "./KissPhase";

/** Approach over the length, stay for the dwell and part as long as the approach. */
export function timeKiss(
  length: IAutoMovieMotionHumanPhases.Length,
  dwell: IAutoMovieMotionHumanPhases.Length,
): IAutoMovieMotionHumanPhases.ISequence<KissPhase, string> {
  return {
    phases: [
      { name: "approach", length, event: false },
      { name: "contact", length: dwell, still: true },
      { name: "part", length },
    ],
    names: { contact: "ready", part: "relax" },
  };
}
