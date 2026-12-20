import type { IGridRoot } from "./IGridRoot";

/**
 * Signs at the unit interval's ends and the enclosed interior roots.
 *
 * `afterStart` is the sign just after 0.
 */
export interface IGridRoots {
  readonly atStart: number;
  readonly afterStart: number;
  readonly atEnd: number;
  readonly interior: readonly IGridRoot[];
}
