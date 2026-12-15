import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadEyePartsOf } from "../../../internal/head/head-eye-parts/humanHeadEyePartsOf";

/**
 * Original globe and fissure views for the eye module's curve inspection. These
 * are independent parts, not an addition of volume to the head's skin tree.
 *
 * The outer sclera's lateral/vertical diameters and the emmetropic
 * cornea-to-sclera AP length are Bekerman 2014 Table 1. An ellipsoid through
 * those three diameters is a modelling approximation; a separate corneal cap
 * must not add its depth to the already cornea-inclusive AP length. AP
 * placement still uses the retained margin-seat convention, whose 13.5 mm
 * nasion recess and 6.26 mm forward offset are not established by that diameter
 * study. Vertical/lateral placement uses the same own-side pupil datum as the
 * fissure, rather than adding a separate globe rise.
 */
export namespace AutoMovieHumanHeadEyeParts {
  /**
   * Draw both external globes and fissures in their shared pupil frames,
   * calibration mm.
   */
  export function of(plan: IAutoMovieHumanHeadLayout): IAutoMovieViewPart[] {
    return humanHeadEyePartsOf(plan);
  }
}
