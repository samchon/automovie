import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanEyelidProfile,
} from "@automovie/interface";

import { humanEyelidProfilePrepareProfile } from "../../../internal/head/eyelid-profile/humanEyelidProfilePrepareProfile";

/**
 * Transverse eyelid profiles constrained by their generating skin boundary
 * jets.
 */
export namespace AutoMovieHumanEyelidProfile {
  /**
   * Prepare the seated globe for the lid band columns. Each column covers the
   * anterior and rounded surfaces, the margin and the tuck.
   */
  export function prepareProfile(g: IAutoMovieHumanEyelid.IGlobe): IProfile {
    return humanEyelidProfilePrepareProfile(g);
  }

  /** Read one lid column in millimetres, excluding the outer edge. */
  export type IProfile = (
    s: IAutoMovieHumanEyelid.ISample,
    band: number,
    skin: IAutoMovieHumanEyelidProfile.IGenerateSkin,
    drift?: AutoMovieVector3Tuple,
  ) => AutoMovieVector3Tuple[];
}
