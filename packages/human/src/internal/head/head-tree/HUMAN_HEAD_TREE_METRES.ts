/**
 * Metres per calibration millimetre for explicit declarations and operator
 * distances.
 *
 * @evidence contracts/common.md#principled-implementation Converts physical operator and declaration lengths once at the existing interface boundary.
 * @evidence contracts/common.md#clear-and-simple-design One unit constant serves all explicit metre records.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Original source-context parts remain millimetres and are not rescaled by this constant.
 * @evidence contracts/common.md#meaningful-documentation States the source/declaration distinction and units.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data performs no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One scalar owns no resource.
 */
export const HUMAN_HEAD_TREE_METRES: number = 1e-3;
