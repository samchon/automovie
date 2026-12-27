/** A single declared coordinate, in its own units and on the current clock. */
export interface IAccelerationKey {
  /** Resolved statement and value occurrence within it. */
  readonly statement: number;
  /** Index in a key row, or null for a pinned coordinate goal. */
  readonly key: number | null;
  readonly entry: number;
  readonly moment: number;
  readonly second: number;
  readonly time: number;
  readonly value: number;
  readonly tolerance: number;
  /** The declared signed rate per second, absent from a position pin. */
  readonly rate: number | null;
}
