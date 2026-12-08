import { HUMAN_ARM_PRIOR_PRIOR } from "../arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * The arm prior's bind humerus direction in the left anatomical frame.
 *
 * Basis (`ESTIMATE`): provisional bind-pose unit vector sourced from
 * `HUMAN_ARM_PRIOR_PRIOR.arm.upper` for legacy shoulder-cap angle derivation;
 * retained as a pure constant re-export for `internal/arm/shoulder-cap/*`.
 */
export const HUMAN_F1_SHOULDER_CAP_HUMERUS: readonly number[] = HUMAN_ARM_PRIOR_PRIOR.arm.upper;
