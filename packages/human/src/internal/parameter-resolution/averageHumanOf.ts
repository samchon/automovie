import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { HUMAN_AVERAGE_PARAMETERS } from "./HUMAN_AVERAGE_PARAMETERS";

/** Average person of the sex that a record states. Without a readable sex it is the woman, as in the anatomy resolver. */
export function averageHumanOf(input: unknown): IAutoMovieHumanParameters {
  let value: unknown = input;
  for (const key of ["body", "anatomy", "sex"])
    value =
      typeof value === "object" && value !== null ? (value as Readonly<Record<string, unknown>>)[key] : undefined;
  return HUMAN_AVERAGE_PARAMETERS[value === "male" ? "male" : "female"];
}
