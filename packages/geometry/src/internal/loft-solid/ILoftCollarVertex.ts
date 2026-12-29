/**
 * Boundary vertex on a closed monotonic-turn ring in unwrapped loft chart
 * coordinates `(turn, station)`.
 */
export interface ILoftCollarVertex {
  /** Existing mesh vertex index to reuse verbatim (no new vertices created). */
  readonly id: number;
  /** Periodic circumferential chart coordinate in `[0, 1)` (unwrapped internally). */
  readonly turn: number;
  /** Axial chart station along the loft tube. */
  readonly station: number;
}
