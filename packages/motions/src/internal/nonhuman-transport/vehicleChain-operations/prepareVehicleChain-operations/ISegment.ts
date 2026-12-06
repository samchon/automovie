/** A stretch pedalled in one gear. */
export interface ISegment {
  start: number;
  development: number;
  /** Crank turns at its start. */
  base: number;
  /** Pedalled roll at its start. */
  at: number;
}
