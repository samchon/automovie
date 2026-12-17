import type { IAutoMovieArchetypeError } from "@automovie/interface";

/** Keep the offending measurement separate from the requested limit. */
export function skirtError(
  path: string,
  value: unknown,
  expected: string,
): IAutoMovieArchetypeError {
  return {
    domain: "archetype",
    archetype: "skirt",
    severity: "error",
    kind: "parameter",
    path,
    axis: path,
    value,
    expected,
    feasible: null,
    reason: "The skirt requires " + expected + ".",
    fix: "Check " + path + " against the cut, support and relaxation settings.",
  };
}
