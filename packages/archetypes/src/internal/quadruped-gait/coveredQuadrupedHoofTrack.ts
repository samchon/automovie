import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";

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
