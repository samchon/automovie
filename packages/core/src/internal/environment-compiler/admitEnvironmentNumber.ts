import type { IAutoMovieErrorRange } from "@automovie/interface";

import type { IEnvironmentFinding } from "./IEnvironmentFinding";

/**
 * Whether a stated number lies in its range; reports one that does not.
 *
 * @param path Where the content states it.
 * @param value The number.
 * @param range What it must lie in; every finite number when a bound is `null`.
 * @param report Takes the finding.
 */
export function admitEnvironmentNumber(
  path: string,
  value: number,
  range: Omit<IAutoMovieErrorRange, "kind">,
  report: (finding: IEnvironmentFinding) => void,
): boolean {
  const { minimum, maximum, open, whole } = range;
  const above: boolean =
    minimum === null ||
    (open === "minimum" || open === "both" ? value > minimum : value >= minimum);
  const below: boolean =
    maximum === null ||
    (open === "maximum" || open === "both" ? value < maximum : value <= maximum);
  if (
    Number.isFinite(value) &&
    above &&
    below &&
    (whole !== true || Number.isInteger(value))
  )
    return true;
  report({
    kind: "parameter",
    axis: path,
    value,
    reason: `"${path}" of ${value} lies outside its range`,
    fix: "state a number inside the range",
    feasible: { kind: "range", ...range },
  });
  return false;
}
