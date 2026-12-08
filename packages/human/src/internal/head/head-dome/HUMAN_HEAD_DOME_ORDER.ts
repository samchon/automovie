/**
 * Control points per section, a multiple of 4.
 *
 * @evidence contracts/common.md#principled-implementation Keeps equal quadrant subdivisions in the engine loft's section order.
 * @evidence contracts/common.md#clear-and-simple-design One order is shared by the cap's sections.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts The fixed order is not selected from a fixture or failed join.
 * @evidence contracts/common.md#meaningful-documentation States control-point count and four-quarter divisibility.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A scalar order has no algorithm.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar order coordinates no work.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources A scalar order retains no resources.
 */
export const HUMAN_HEAD_DOME_ORDER: number = 16;
