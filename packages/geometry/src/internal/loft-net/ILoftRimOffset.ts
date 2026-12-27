/** A neighbour and its destination on the rim, before adding the transverse offset. */
export interface ILoftRimOffset {
  readonly on: number;
  readonly off: number;
  readonly along: number;
  readonly round: number;
  readonly across: readonly [number, number];
  readonly before: number;
  readonly after: number;
}
