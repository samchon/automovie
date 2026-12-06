/**
 * Each span's nearest moving heading: `before[k]` the heading of the last
 * moving span at or before span k, `after[k]` of the first at or after it,
 * null where none moves.
 */
export interface IFormationTrajectorySpanHeadings {
  before: readonly (number | null)[];
  after: readonly (number | null)[];
}
