import type {
  IAutoMovieHumanBreastDome,
  IAutoMovieHumanTrunkFeature,
} from "@automovie/interface";

import { humanBreastDomeCreate } from "../../../internal/chest/breast-dome/humanBreastDomeCreate";
import { humanBreastDomeSurface } from "../../../internal/chest/breast-dome/humanBreastDomeSurface";

/**
 * The breast's dome: the profile swept over the footprint in the breast's own
 * frame, a height field about the bust point along the breast's axis. No
 * nipple is modelled (construction.md).
 */
export namespace AutoMovieHumanBreastDome {
  /**
   * The dome as a feature.
   *
   * @param input The frame, footprint and projection.
   * @returns The breast as a height field.
   */
  export function create(
    input: IAutoMovieHumanBreastDome.IInput,
  ): IAutoMovieHumanTrunkFeature {
    return humanBreastDomeCreate(input);
  }

  /**
   * The dome's surface as a grid of body points, rows along the up axis and
   * columns along the lateral axis, for drawing the piece alone.
   *
   * @param feature The dome.
   * @param rows Samples along up, at least 2.
   * @param columns Samples along lateral, at least 2.
   * @returns Body points, mm.
   */
  export function surface(
    feature: IAutoMovieHumanTrunkFeature,
    rows: number,
    columns: number,
  ): IAutoMovieHumanBreastDome.SurfaceResult {
    return humanBreastDomeSurface(feature, rows, columns);
  }
}
