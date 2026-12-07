/**
 * Layers of the sunk stem under the base.
 *
 * @evidence contracts/common.md#principled-implementation Retains four constant-radius embedding stations before the cap base.
 * @evidence contracts/common.md#clear-and-simple-design One station-count constant serves the sunk stem.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts This fixed resolution is independent of person and join outcome.
 * @evidence contracts/common.md#meaningful-documentation Names the hidden-stem sampling role.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar count has no algorithm.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar count coordinates no work.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar count retains no resources.
 */
export const HUMAN_HEAD_DOME_STEM: number = 4;
