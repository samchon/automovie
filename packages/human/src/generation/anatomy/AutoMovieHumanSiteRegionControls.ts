import type {
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSiteRegionControls,
} from "@automovie/interface";

import { humanSiteRegionControlsCreate } from "../../internal/calibration/site-region-controls/humanSiteRegionControlsCreate";

/**
 * A shared distal C2 scalar region, directly authored from original site
 * inputs. Its bounded local law replaces whole-limb natural-spline coupling.
 * Both consumers receive the same angle coordinate and original parameter jets;
 * world continuity separately requires their shared axis/native field. The
 * angle endpoints still depend on the limb's proximal/distal reaches; this
 * removes proximal constraints, not every proximal shape dependency.
 */
export namespace AutoMovieHumanSiteRegionControls {
  /**
   * Prepare the named support site through the actual distal cap in the common
   * material chart.
   */
  export function create(
    input: IAutoMovieHumanSectionSource,
    supportName: string,
  ): IAutoMovieHumanSiteRegionControls.IOutput {
    return humanSiteRegionControlsCreate(input, supportName);
  }
}
