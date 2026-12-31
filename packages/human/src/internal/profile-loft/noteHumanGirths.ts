import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { HumanGirthMiss } from "./limb/HumanGirthMiss";

/** Name each measure that one part of the skin does not reach. */
export function noteHumanGirths(
  notes: IAutoMovieConstructionDiagnostic[],
  node: string,
): HumanGirthMiss {
  const report: HumanGirthMiss = (measure, place, asked, drawn, fit, unit) => {
    notes.push({
      node, contract: "the measures that were asked for",
      detail: `${measure} at place ${place} is ${drawn.toFixed(2)} ${unit ?? "mm"} on the skin and not ${asked.toFixed(2)} ${unit ?? "mm"}. The nearest shape is drawn.`
        + (fit ? ` ${fit}` : ""),
    });
  };
  return Object.assign(report, {
    missing(
      measure: string,
      place: number,
      asked: number,
      reason: string,
    ): void {
      notes.push({
        node,
        contract: "the measures that were asked for",
        detail: `No ${measure} tape at place ${place} for ${asked} mm. ${reason}`,
      });
    },
  });
}
