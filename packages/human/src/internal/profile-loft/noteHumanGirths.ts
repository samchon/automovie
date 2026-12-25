import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { HumanGirthMiss } from "./limb/HumanGirthMiss";

/** Name each measure that one part of the skin does not reach. */
export function noteHumanGirths(notes: IAutoMovieConstructionDiagnostic[], node: string): HumanGirthMiss {
  return (measure, place, asked, drawn) => {
    notes.push({
      node, contract: "the measures that were asked for",
      detail: `${measure} at place ${place} is ${drawn.toFixed(2)} mm on the skin and not ${asked.toFixed(2)} mm. The nearest shape is drawn.`,
    });
  };
}
