import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanNeckSurface,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanNeckSurfaceSamplingSection } from "../../../internal/neck/neck-surface-sampling/humanNeckSurfaceSamplingSection";

/**
 * Source evaluation and physical copying for the prepared exterior descriptor.
 * Path selection and the public descriptor remain owned by NeckSurface.
 */
export namespace AutoMovieHumanNeckSurfaceSampling {
  /**
   * Copy one source ring and its independent dense measurement in metres.
   */
  export function section(
    chain: IAutoMovieLoftChain,
    station: number,
    requestedHeight: number,
    phases: readonly number[],
    scale: number,
  ): IAutoMovieResult<IAutoMovieHumanNeckSurface.ISection, IAutoMovieGeometryError, null> {
    return humanNeckSurfaceSamplingSection(
      chain,
      station,
      requestedHeight,
      phases,
      scale,
    );
  }

  /**
   * Physical unit conversion of an owned point, without changing its source.
   */
  export function scaled(
    point: Readonly<AutoMovieVector3Tuple>,
    scale: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.scale(point, scale);
  }
}
