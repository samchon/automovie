import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


/** A rebuilt cycle's optional exact segments. */
export interface ISolidClipCarriedResult {
  segments?: (IAutoMovieSolidCycle.IExactSegment | null)[];
}
