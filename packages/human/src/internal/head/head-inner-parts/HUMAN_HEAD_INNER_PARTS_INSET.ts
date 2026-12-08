/**
 * Depth of an inner part's base inside its parent, mm.
 *
 * @evidence contracts/common.md#principled-implementation Declares the existing 1.5 mm embedding allowance, not measured tissue thickness.
 * @evidence contracts/common.md#clear-and-simple-design One allowance serves the inner-part constructors.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts The allowance is independent of person, mesh and join outcome.
 * @evidence contracts/common.md#meaningful-documentation Names its embedding role and calibration millimetres.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar constant selects no algorithm.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar constant coordinates no computation.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar constant owns no retained population or handles.
 */
export const HUMAN_HEAD_INNER_PARTS_INSET: number = 1.5;
