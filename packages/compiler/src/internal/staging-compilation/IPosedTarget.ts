import type { IAutoMovieResolvedPart } from "@automovie/interface";

import type { ISolvedKnot } from "./ISolvedKnot";
import type { ITarget } from "./ITarget";

/** A target with its pose. */
export interface IPosedTarget extends ITarget {
  /** Its pose, with rates only where a statement asks for a speed. */
  readonly knot: ISolvedKnot;

  /** What takes its value from this pose. A base states everything else. */
  readonly laid: readonly IAutoMovieResolvedPart.IUnknown[];
}
