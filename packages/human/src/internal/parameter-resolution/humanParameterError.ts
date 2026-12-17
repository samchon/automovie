import type { IAutoMovieHumanError } from "@automovie/interface";

/** Keep external documents and compound observations out of diagnostics. */
export function humanParameterError(
  kind: IAutoMovieHumanError["kind"],
  path: string,
  expected: string,
  reason: string,
  value: number | null = null,
): IAutoMovieHumanError {
  return {
    domain: "human",
    kind,
    severity: "error",
    path,
    value,
    expected,
    reason,
    fix: `Supply ${expected} at ${path}.`,
  };
}
