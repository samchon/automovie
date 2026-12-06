/**
 * Existing blend-width share of each actual normal-section radius.
 *
 * @evidence contracts/common.md#principled-implementation Supplies the existing normal-section blend-width rule.
 * @evidence contracts/common.md#clear-and-simple-design One declared policy serves both incident rails.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts This policy does not repair mismatched original sections or certify a successful join.
 * @evidence contracts/common.md#meaningful-documentation Names its local rolling-width role.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data performs no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One scalar owns no resource.
 */
export const HUMAN_HEAD_TREE_SHARE: number = 0.5;
