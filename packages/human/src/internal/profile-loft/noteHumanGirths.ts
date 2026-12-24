import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { HumanGirthMiss } from "./limb/HumanGirthMiss";

/** Name each girth that one part of the skin does not reach. */
export function noteHumanGirths(
  notes: IAutoMovieConstructionDiagnostic[],
  node: string,
): HumanGirthMiss {
  return (place, asked, drawn) => {
    notes.push({
      node,
      contract: "the girths that were asked for",
      detail: `At place ${place} the skin measures ${drawn.toFixed(2)} mm round and not ${asked.toFixed(2)} mm. The nearest shape is drawn.`,
    });
  };
}
