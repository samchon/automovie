import type { ILevelPoint } from "./ILevelPoint";

/** A contact on the common plane and the part of the whole load that it takes. */
export interface ISharedContact {
  /** Corners of the region where it can press, metres. */
  readonly corners: readonly ILevelPoint[];

  /** Least part, 0 to 1. */
  readonly least: number;

  /** Greatest part, at least `least`. */
  readonly most: number;
}
