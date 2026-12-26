/** A shared knot. Without offsets, all coordinates rest. */
export interface ITrackMark {
  readonly second: number;
  readonly offsets?: ReadonlyMap<string, number>;
  readonly share?: number;
}
