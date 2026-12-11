import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { isArchetypeError } from "../seeded-parameters/isArchetypeError";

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
    if (isArchetypeError(error)) return undefined;
    throw error;
  }
}
