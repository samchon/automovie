/** A neighbour and its destination on the rim, before adding the transverse offset. */
export interface ILoftRimOffset {
  readonly on: number;
  readonly off: number;
  readonly along: number;
  readonly round: number;
  readonly across: readonly [number, number];
  readonly before: number;
  readonly after: number;
  /** Offset length and signed areas in the chart's length units.
   * The local bracket can collapse at an endpoint. */
  readonly size: number;
  readonly chordArea: number;
  readonly localArea: number | null;
}
