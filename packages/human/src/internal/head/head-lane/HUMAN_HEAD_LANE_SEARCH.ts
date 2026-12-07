/**
 * Existing share of the head-mass station range used by the body's neck-fold
 * search.
 *
 * @evidence contracts/common.md#principled-implementation Bounds the existing intersection search on the actual head source.
 * @evidence contracts/common.md#clear-and-simple-design One explicit search policy supplies the lane record.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts This does not move a source, create contact or certify internal overlap.
 * @evidence contracts/common.md#meaningful-documentation Names its search-only, dimensionless role.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar executes no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar owns no resource.
 */
export const HUMAN_HEAD_LANE_SEARCH: number = 0.3;
