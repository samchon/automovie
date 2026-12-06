/**
 * Existing width cap as a share of the rail's nearer station end distance.
 *
 * @evidence contracts/common.md#principled-implementation Limits blend width using the existing operator's end-distance rule.
 * @evidence contracts/common.md#clear-and-simple-design A single bound is included in each join's width record.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts It does not extend a cap domain or replace a missing source derivative.
 * @evidence contracts/common.md#meaningful-documentation States its station-distance and rail role.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data performs no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One scalar owns no resource.
 */
export const HUMAN_HEAD_TREE_END: number = 0.5;
