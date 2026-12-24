import type { RingPoint } from "./RingPoint";

/** A ring of parallel hinges and slides across them, seen along the hinges in one pose. */
export interface IRingView {
  /** Where the end has to be, metres, fixed in the first frame. */
  readonly goal: RingPoint;

  /** Where it is, fixed in the second frame. */
  readonly end: RingPoint;

  /** What each coordinate does to all that lies behind it on the way from the first frame to the second, in that order. */
  readonly joints: readonly IRingView.IJoint[];
}
export namespace IRingView {
  /** One coordinate of the ring. */
  export interface IJoint {
    readonly coordinate: number;

    /** Turn by one unit, radians, 0 for a slide. */
    readonly turn: number;

    /** Point about which it turns, unused for a slide. */
    readonly pivot: RingPoint;

    /** Movement of the end by one unit, metres. */
    readonly shift: RingPoint;
  }
}
