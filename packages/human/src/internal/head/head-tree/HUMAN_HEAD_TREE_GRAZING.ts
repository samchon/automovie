/**
 * Existing least admitted tangent-plane angle, radians.
 *
 * @evidence contracts/common.md#principled-implementation Supplies the existing engine grazing-admission rule.
 * @evidence contracts/common.md#clear-and-simple-design Every join receives one explicit angle policy.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts A refusal is not bypassed by changing this value or distorting the source.
 * @evidence contracts/common.md#meaningful-documentation Names the angle, units and admission role.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data performs no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One scalar owns no resource.
 */
export const HUMAN_HEAD_TREE_GRAZING: number = (5 * Math.PI) / 180;
