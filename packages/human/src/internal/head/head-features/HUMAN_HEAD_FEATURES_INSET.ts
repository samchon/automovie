/**
 * Existing nominal inward embedding allowance, calibration mm.
 *
 * @evidence contracts/common.md#principled-implementation Declares the retained 3 mm allowance separately from the host-sagitta estimate and actual intersection checks.
 * @evidence contracts/common.md#clear-and-simple-design One scalar serves this feature assembly.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts The allowance is not measured tissue thickness, a person branch or a response to a failed join.
 * @evidence contracts/common.md#meaningful-documentation States its nominal embedding role and calibration units.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar constant chooses no algorithm.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar constant coordinates no work.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar constant retains no resources.
 */
export const HUMAN_HEAD_FEATURES_INSET: number = 3;
