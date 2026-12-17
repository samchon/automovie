import type { AutoMovieHumanSide } from "@automovie/interface";

/** Where a physical point lies on its sewn row. */
export interface ITrouserWearStation {
  readonly side: AutoMovieHumanSide;
  /** One for a front quarter, minus one for a back quarter. */
  readonly face: number;
  /** Row of its quarter, shared by all four quarters down to the fork. */
  readonly row: number;
  /** Pattern height, the fork at zero and the waist at the rise. */
  readonly height: number;
  /**
   * Weight of the leg section against the seat's, rising smoothly from zero
   * at the full seat to one at the fork with level ends.
   */
  readonly blend: number;
  /** Sewn distance from the centre seam, or from the inseam below the fork. */
  readonly arc: number;
  /**
   * Sewn distance from the crotch tip's abscissa, the arc of the fork row.
   * The rise ends horizontally, so rows near the fork share these columns.
   */
  readonly abscissa: number;
  /** Sewn width of its quarter on this row. */
  readonly width: number;
}
