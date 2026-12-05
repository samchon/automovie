/**
 * Sagittal segment ratio Sn-Gn'/C-Gn', not a vertical projection (Legan and Burstone 1980).
 *
 * @evidence contracts/common.md#principled-implementation The adopted cohort ratio supplies cervical()'s diagnostic construction only.
 * @evidence contracts/common.md#clear-and-simple-design One named clinical constant stays separate from source dimensions.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts It supplies no individual skin point or derivative constraint.
 * @evidence contracts/common.md#meaningful-documentation Names the metric and primary source.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar executes no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar owns no resources.
 */
export const HUMAN_HEAD_MASS_PART_HEIGHT_DEPTH: number = 1.2;
