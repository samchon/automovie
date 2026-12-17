import type { IAutoMovieHumanParameters } from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_PARAMETER_SCHEMA_VERSION } from "./HUMAN_PARAMETER_SCHEMA_VERSION";

/** Serialize only the frozen author groups, before prediction and posing. */
export function describeHumanAuthor(
  parameters: Omit<IAutoMovieHumanParameters, "pose">,
): AutoMovieHumanParameters.IAdmission {
  return Object.freeze({
    parameters,
    identity: JSON.stringify({
      schema: HUMAN_PARAMETER_SCHEMA_VERSION,
      parameters,
    }),
  });
}
