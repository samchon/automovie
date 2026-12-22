import type { IAutoMovieSolidCycle } from "@automovie/interface";

/** A rebuilt cycle's optional exact segments. */
export interface ISolidClipCarriedResult {
  segments?: (IAutoMovieSolidCycle.IExactSegment | null)[];
}
