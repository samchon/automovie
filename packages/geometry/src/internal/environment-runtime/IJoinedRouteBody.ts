/** Physical clearance limits of a body crossing inter-space links (#8813). */
export interface IJoinedRouteBody {
  /** Required clear width in metres. */
  readonly width: number;
  /** Required clear headroom in metres. */
  readonly height: number;
  /** Maximum climbable vertical sill step in metres. */
  readonly maxStepHeight?: number;
  /** Maximum crossable horizontal gap in metres. */
  readonly maxGap?: number;
}
