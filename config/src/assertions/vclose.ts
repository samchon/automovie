import { areComponentsWithinTolerance } from "../internal/comparison/areComponentsWithinTolerance.ts";

/** Compare all three vector components with the same absolute tolerance. */
export function vclose(
  v: { readonly x: number; readonly y: number; readonly z: number },
  e: { readonly x: number; readonly y: number; readonly z: number },
  eps: number = 1e-6,
): boolean {
  return areComponentsWithinTolerance(v, e, eps);
}
