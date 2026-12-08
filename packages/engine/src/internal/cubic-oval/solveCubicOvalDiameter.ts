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
  let lo: number = 0,
    hi: number = circumference / 2;
  for (let i: number = 0; i < 64; i++) {
    const mid: number = (lo + hi) / 2;
    if (measureCubicOvalPerimeter(mid, fixedDiameter) < circumference) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
