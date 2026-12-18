import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { measureCubicOvalPerimeter } from "./measureCubicOvalPerimeter";

/**
 * Resolve the other diameter with 64 bisections while preserving the supplied
 * fixed diameter; no aspect bound is imposed here.
 */
export function solveCubicOvalDiameter(
  circumference: number,
  fixedDiameter: number,
): number {
  if (fixedDiameter <= 0 || circumference <= 2 * fixedDiameter)
    throw new Error("Incompatible cubic oval circumference and fixed diameter");
  return bracketedBisection(
    (diameter: number): boolean =>
      measureCubicOvalPerimeter(diameter, fixedDiameter) < circumference,
    0,
    circumference / 2,
    circumference * powBinary64(2, -64.5),
    "middle",
  );
}
