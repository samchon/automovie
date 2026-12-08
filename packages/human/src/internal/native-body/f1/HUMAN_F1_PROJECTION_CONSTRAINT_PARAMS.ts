import type { IHumanProjectionConstraintParams } from "../projection-constraint/IHumanProjectionConstraintParams";

/**
 * Pure F1 numerical preset for scalar projection-constraint inversion
 * (`ESTIMATE`: search domain `[base / 4, 4 * base]`, 9 uniform probes,
 * `1e-6` mm root tolerance, 64 max iterations).
 */
export const HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS: IHumanProjectionConstraintParams =
  {
    minRatio: 0.25,
    maxRatio: 4,
    probeCount: 9,
    rootTolerance: 1e-6,
    maxIterations: 64,
  };
