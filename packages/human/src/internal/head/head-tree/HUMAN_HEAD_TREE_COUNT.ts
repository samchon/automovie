/**
 * Existing trace population per join.
 *
 * @evidence contracts/common.md#principled-implementation Supplies the engine's declared trace discretization policy.
 * @evidence contracts/common.md#clear-and-simple-design One count is passed to every join.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Trace samples do not redefine or fit original geometry.
 * @evidence contracts/common.md#meaningful-documentation Names the per-join population.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data performs no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One scalar owns no resource.
 */
export const HUMAN_HEAD_TREE_COUNT: number = 64;
