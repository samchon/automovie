import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieResult,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import * as implementation from "../internal/surface-frame/engineLoftFrameSource";
import { readGeometryFailureReason } from "../internal/geometry-result/readGeometryFailureReason";

/**
 * Explicit actual-axis ownership of a loft's frame, with the original Hermite
 * fallback.
 */
export namespace AutoMovieEngineLoftFrameSource {
  /**
   * Retain an analytic axis on every final loft layer, replacing resplined
   * frame jets.
   */
  export function retain(
    chain: IAutoMovieLoftChain,
    axis: IAutoMovieViewAxis.IAxis,
  ): IAutoMovieLoftChain {
    return implementation.retain(chain, axis);
  }

  /** Validate a present retained source without changing its meaning. */
  export function validate(layer: IAutoMovieLoftChain.ILayer): void {
    const admitted = implementation.validate(layer);
    if (!admitted.success) throw new Error(readGeometryFailureReason(admitted));
  }

  /**
   * Actual frame jet of an unchanged common-source interval, or null for a
   * layer-defined boundary.
   */
  export function actual(
    a: IAutoMovieLoftChain.ILayer,
    b: IAutoMovieLoftChain.ILayer,
    station: number,
    parameter?: IAutoMovieConstructionOutlineParameter,
  ): IAutoMovieResult<IAutoMovieViewAxisJet.IJet | null, IAutoMovieGeometryError, null> {
    return implementation.actual(a, b, station, parameter);
  }

  /**
   * Source frame or the original component/rotation Hermite between bracketed
   * layers.
   */
  export function frame(
    chain: IAutoMovieLoftChain,
    s: number,
    lo: number,
    hi: number,
  ): IAutoMovieResult<IAutoMovieLoftSectionFrame, IAutoMovieGeometryError, null> {
    return implementation.frame(chain, s, lo, hi);
  }
}
