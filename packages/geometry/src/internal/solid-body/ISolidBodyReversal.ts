import type { ISolidGridReadings } from "../solid-chart-mesh/ISolidGridReadings";

/** The normal check of one blend, and the grid it read on the way. */
export interface ISolidBodyReversal {
  readonly reversed: boolean;

  /** Null when a normal reverses or a grid node was read with a warning. */
  readonly readings: ISolidGridReadings | null;
}
