import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";

/** One body on the way from the world to a body whose bounds are asked. */
export interface IBoundChain {
  /** Its rig. */
  readonly rig: IAutoMovieResolvedRig;

  /** Its curves, with a piece for each pass that the interval meets. */
  readonly curves: IBodyCurves;

  /**
   * Numbers of its links whose movement counts, a parent before its children: those on the
   * way to the link that holds the next body, or all of the last body.
   */
  readonly links: readonly number[];
}
