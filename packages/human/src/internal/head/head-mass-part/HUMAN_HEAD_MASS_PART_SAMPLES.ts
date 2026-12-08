/**
 * Ring samples of the emitted chain, distinct from original source knots.
 *
 * @evidence contracts/common.md#principled-implementation Supplies the existing engine's rendering sample policy.
 * @evidence contracts/common.md#clear-and-simple-design Passed once as part.samples.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Samples neither redefine the source nor establish anatomical acceptance.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes rendered rings from authored scalar data.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A constant executes no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One module scalar owns no resources.
 */
export const HUMAN_HEAD_MASS_PART_SAMPLES: number = 256;
