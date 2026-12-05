/**
 * Ring samples of the emitted chain.
 *
 * @evidence contracts/common.md#principled-implementation Declares the retained ring sampling hint separately from source knot ordinates.
 * @evidence contracts/common.md#clear-and-simple-design One sampling hint is returned with the cap view.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts The count does not fit a reference or suppress diagnostics.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes ring sampling from axial layers and section order.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar sampling hint has no algorithm.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar hint coordinates no work.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar hint retains no resources.
 */
export const HUMAN_HEAD_DOME_SAMPLES: number = 64;
