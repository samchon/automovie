/** A part of a phase in which every curve from outside is one cubic. */
export interface IMassSpan {
  /** Index of the phase in its group. */
  readonly phase: number;

  /** Seconds. */
  readonly begin: number;
  readonly end: number;

  /** Height of the centre since the begin, metres, from the lowest order up. */
  readonly height: readonly number[];
}
