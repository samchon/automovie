/**
 * Existing blend rows between the incident rails.
 *
 * @evidence contracts/common.md#principled-implementation Supplies the engine's blend representation population.
 * @evidence contracts/common.md#clear-and-simple-design One integer is passed through every join.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Row count does not establish original section sharing or geometric continuity.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes blend rows from original source stations.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data performs no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One scalar owns no resource.
 */
export const HUMAN_HEAD_TREE_ROWS: number = 4;
