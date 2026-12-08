/**
 * Control points per rendered section, a multiple of four.
 *
 * @evidence contracts/common.md#principled-implementation Supplies the engine loft's representation order without changing original scalar inputs.
 * @evidence contracts/common.md#clear-and-simple-design One numeric policy is passed as part.order.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts This is not a fitted anatomical dimension or an admission tolerance.
 * @evidence contracts/common.md#meaningful-documentation States the section representation role and multiple-of-four requirement.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A constant executes no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One module scalar owns no resources.
 */
export const HUMAN_HEAD_MASS_PART_ORDER: number = 64;
