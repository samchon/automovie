import { PHYSICAL_TARGET_LIMITS } from "../physical-simulation/PHYSICAL_TARGET_LIMITS";

/**
 * Admit a residual's dimension.
 */
export function admitSolvePhysicalTargetForestResidual(residual: number[]): number[] {
  if (!residual.length || residual.length > PHYSICAL_TARGET_LIMITS.rows)
    throw new Error("Invalid articulated target residual budget");
  return residual;
}
