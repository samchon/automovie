import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { boundHumanPatchDeviation } from "./boundHumanPatchDeviation";
import { orientedPatch } from "./orientedPatch";

/**
 * A bicubic derivative is a convex combination of its twelve forward
 * differences. If every pair has positive projected cross product, so
 * does the entire Jacobian. Bisect inconclusive hulls, keeping the same
 * orientation through the children. Never accept an unresolved leaf.
 */
export function certifyHumanJoinPatch(net: readonly AutoMovieVector3Tuple[], toleranceMm: number = 1000 * HUMAN_SKIN_ACCURACY): boolean {
  // The same six levels as the independent atlas construction. Test
  // both requirements. Flatness alone cannot certify a folded cell.
  return boundHumanPatchDeviation(net, 6) <= toleranceMm && orientedPatch(net);
}
