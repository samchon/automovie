import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { humanBindFindings } from "../model/humanBindFindings";
import { humanFinding } from "../model/humanFinding";
import { HUMAN_PARAMETER_FIELDS } from "../parameter-resolution/HUMAN_PARAMETER_FIELDS";

export function registeredConstructionFindings(
  input: IAutoMovieModelProducts.ISkinPreparation,
  producer: string,
): ReturnType<typeof humanFinding>[] {
  const errors: ReturnType<typeof humanFinding>[] = humanBindFindings(input);
  const { construction, parameters }: IAutoMovieModelProducts.ISkinPreparation = input;
  if (!input.bind?.length)
    errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
      "paired native bind and T stations", "No native bind posture was registered."));
  if (construction.construction === "cage") {
    errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
      "registered section sketches with ordered anatomical phases",
      "The station frames do not identify the skin triangles cut by each limb or digit."));
    errors.push(humanFinding(producer, "unsupported", ["construction"],
      "matched branch ports and directed facial boundary loops",
      "Aligned sections do not define the branch junctions, eyelid margins or oral opening."));
    return errors;
  }

  // The detached request has already consumed its declared survey prior.
  // Passing gaps to the body resolver would silently run another prediction.
  const anatomy: IAutoMovieHumanBodyAnatomy = parameters.body.anatomy;
  for (const key of Object.keys(HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields) as (keyof IAutoMovieHumanBodyAnatomy)[])
    if (anatomy[key] === undefined)
      errors.push(humanFinding(producer, "unsupported", ["human", "parameters", "body", "anatomy", key],
        "an observed or survey-resolved measurement", `No registered value for ${key}.`));
  for (const key of ["hands", "feet"] as const)
    if (!parameters.extremities?.[key])
      errors.push(humanFinding(producer, "unsupported", ["human", "parameters", "extremities", key],
        "independent left and right measurements", `Missing ${key} for the distal charts.`));
  if (parameters.extremities?.footAssembly === "independent")
    errors.push(humanFinding(producer, "unsupported", ["human", "parameters", "extremities", "footAssembly"],
      "joined ankles", "The neutral leg and foot share one ankle section."));
  if (construction.mouth)
    errors.push(humanFinding(producer, "unsupported", ["mouth"],
      "a registered oral aperture and lining", "The closed lip chart has no independent mouth piece grids."));
  for (const name of Object.keys(construction.eyeGrid ?? {}))
    errors.push(humanFinding(producer, "unsupported", ["eyeGrid", name],
      "a globe sampled by piece chord", "The biometric globe has no named loft grid.", name));
  for (const [name, grid] of Object.entries(construction.grid ?? {}))
    if (name !== "trunk")
      for (const [index, window] of grid.windows?.entries() ?? [])
        if (window.ports)
          errors.push(humanFinding(producer, "unsupported", ["grid", name, "windows", index, "ports"],
            "a registered trunk port", "This chart has no port-relative station map.", name));
  return errors;
}
