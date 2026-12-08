import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * The authored surface under a point, or none where no plane covers it.
 */
export function coveredQuadrupedHoofTrack(
  footing: AutoMovieArchetypeQuadrupedFooting.IPlan,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): AutoMovieArchetypeQuadrupedFooting.ILanding | undefined {
  try {
    return footing.landing(point, rotation);
  } catch (error) {
    if (error instanceof AutoMovieArchetypeRefusal) return undefined;
    throw error;
  }
}
