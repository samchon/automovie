/**
 * A sweep point awaiting its writer.
 *
 * Holds the sweep, domain point, finest spacing on each side, and the writer
 * once made.
 */
export interface IPendingSweepPoint {
  sweep: string;
  u: number;
  v: number;
  cell: [number, number, number, number];
  write: (out: Float64Array, at: number) => void;
}
