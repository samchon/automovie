import type { IObjectPart } from "../object-parts/IObjectPart";

/** The way of a rod that keys turn on and its two sides, unit vectors of the object. */
export interface IRodFrame {
  /** Out of the instrument. */
  readonly out: IObjectPart.Point;

  /** Along the rod. */
  readonly along: IObjectPart.Point;

  /** From the rod to the pads: `out` crossed with `along`. */
  readonly across: IObjectPart.Point;

  /** Lays `+X`, `+Y` and `+Z` along `out`, `along` and `across`. */
  readonly turn: IObjectPart.Turn;
}
