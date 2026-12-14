/** A time strictly inside a segment, at a share of its span. */
export interface IMotionKeyInterior {
  readonly type: "inside";
  readonly segment: number;
  readonly share: number;
}
