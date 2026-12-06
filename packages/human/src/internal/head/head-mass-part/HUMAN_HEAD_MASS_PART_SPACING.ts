/**
 * Largest retained source-station interval, calibration mm.
 *
 * @evidence contracts/common.md#principled-implementation Subdivides anatomical spans before the engine loft; named source sites remain included.
 * @evidence contracts/common.md#clear-and-simple-design One physical spacing supplies mass stations and the neck source builder.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts It is not a continuity tolerance, source measurement or per-person fit.
 * @evidence contracts/common.md#meaningful-documentation States physical units and retained-station ownership.
 * @evidenceExclude contracts/performance.md#efficient-algorithms A constant executes no work.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No preparation occurs.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources One module scalar owns no resources.
 */
export const HUMAN_HEAD_MASS_PART_SPACING: number = 2;
