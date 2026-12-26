import type { ISweptLinks } from "../tree-sweep/ISweptLinks";

/** The pose of a rig at one point of a box. */
export interface IPlacedBox {
  /** The value of every coordinate, also of those that follow others. */
  readonly values: Float64Array;

  /** The links there, with what each coordinate moves. */
  readonly swept: ISweptLinks;
}
