import type { IAutoMovieEngineRefusal } from "@automovie/engine";

/** A ground imprint's refusal of one authored contact. */
export function refuseImprintContact(
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<"contact"> {
  return { success: false, type: "contact", axis, value, feasible: null, fix };
}
