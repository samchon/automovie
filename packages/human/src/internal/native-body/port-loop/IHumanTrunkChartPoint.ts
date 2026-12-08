/**
 * Point expressed in a straight trunk axis chart: longitudinal `station`
 * along the axis from its foot (mm) and orthonormal cross-section coordinates
 * `(u, v)` (mm), where phase is `atan2(v, u)`.
 */
export interface IHumanTrunkChartPoint {
  /** Longitudinal coordinate along the straight trunk axis, mm. */
  readonly station: number;
  /** Coordinate along the chart's forward/up orthogonal axis `u`, mm. */
  readonly u: number;
  /** Coordinate along the chart's right orthogonal axis `v = u x t`, mm. */
  readonly v: number;
}
