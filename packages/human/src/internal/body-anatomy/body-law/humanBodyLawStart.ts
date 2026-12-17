import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import type { IHumanBodyGeneration } from "./IHumanBodyGeneration";
import { humanBodyLawSourcesFromDefinition } from "./humanBodyLawSourcesFromDefinition";

/** Keep the resolved input with its source factories for direct calibration. */
export function humanBodyLawStart(
  definition: IHumanBodyDefinition,
): IHumanBodyGeneration {
  return {
    type: "generated",
    definition,
    sources: humanBodyLawSourcesFromDefinition(definition),
  };
}
