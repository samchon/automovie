/**
 * Existing join-curve gap tolerance, calibration mm.
 *
 * @evidence contracts/common.md#principled-implementation Passes the unchanged physical curve tolerance to the engine in metres.
 * @evidence contracts/common.md#clear-and-simple-design One explicit policy controls each join's tolerance.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts It is not widened to conceal parent-source or intersection failures.
 * @evidence contracts/common.md#meaningful-documentation States physical units and curve-gap meaning.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data performs no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One scalar owns no resource.
 */
export const HUMAN_HEAD_TREE_TOLERANCE: number = 0.05;
