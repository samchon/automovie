import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanTrunkAxis,
  IAutoMovieResult,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanTrunkAxisCreate } from "../../../internal/trunk/trunk-axis/humanTrunkAxisCreate";

/**
 * Place the local AP radius on the world back source in their common
 * root/angle parameter: X=back+radius, anterior=back+2radius. World Y stays
 * physical station. Shared scalar values and both jets at the union of knots
 * give piecewise-polynomial addition, not another fit in physical height.
 * Radial shape, named points and pole values stay owned by their inputs;
 * binary64 copying does not certify final loft fidelity or a smooth cap.
 */
export namespace AutoMovieHumanTrunkAxis {
  /**
   * Add actual source values and parameter jets without recentering their
   * first values. At a closure, an unspecified back jet is minus the radial
   * jet so the axis has zero parameter jets. Back values and explicit jets
   * must already be authored for the radius-selected parameter. This factory
   * replaces any input back.parameter; it does not reparameterize another
   * existing scalar curve or transfer jets from a different parameter.
   *
   * @param back World-X knots, calibration mm, spanning the same endpoints, with jets in the selected radial parameter's normalized span. The current production caller supplies no parameter or authored back jets.
   * @param radius Actual positive AP outline, including bounds and pole jets.
   * @param ends Actual radial closing endpoints, calibration mm.
   * @returns Shared metre axis and back declaration, or the source failure.
   */
  export function create(
    back: IAutoMovieViewPart.IOutline,
    radius: IAutoMovieViewPart.IOutline,
    ends: IAutoMovieViewOutline.IEnds,
  ): IAutoMovieResult<IAutoMovieHumanTrunkAxis.IResult, IAutoMovieGeometryError, null> {
    return humanTrunkAxisCreate(back, radius, ends);
  }
}
