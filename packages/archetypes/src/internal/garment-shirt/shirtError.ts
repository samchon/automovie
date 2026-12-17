import type { IAutoMovieArchetypeError } from "@automovie/interface";

/** Report the offending measurement in the shirt recipe. */
export function shirtError(
  axis: string,
  value: unknown,
  expected: string,
): IAutoMovieArchetypeError {
  return {
    domain: "archetype",
    archetype: "shirt",
    kind: "parameter",
    severity: "error",
    path: axis,
    axis,
    value,
    feasible: null,
    expected,
    reason: "The shirt cannot be cut or placed with this measurement.",
    fix: `Supply ${expected} for ${axis}.`,
  };
}
