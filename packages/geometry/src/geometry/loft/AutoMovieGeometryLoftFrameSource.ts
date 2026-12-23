import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { readLoftChainFrame } from "../../internal/loft/loftChainSampling/readLoftChainFrame";
import * as implementation from "../../internal/surface-frame/engineLoftFrameSource";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "./IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "./IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "./IAutoMovieViewAxisJet";

/**
 * Explicit actual-axis ownership of a loft's frame, with the original Hermite
 * fallback.
 */
export namespace AutoMovieGeometryLoftFrameSource {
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
  export function validate(
    layer: IAutoMovieLoftChain.ILayer,
  ): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
    return implementation.validate(layer);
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
   * layers. Omit the two layer indices to admit the station and resolve a
   * retained cap or its principal interval.
   */
  export function frame(
    chain: IAutoMovieLoftChain,
    s: number,
    ...bracket: [] | [lo: number, hi: number]
  ): IAutoMovieResult<IAutoMovieLoftSectionFrame, IAutoMovieGeometryError, null> {
    return bracket.length === 0
      ? readLoftChainFrame(chain, s)
      : implementation.frame(chain, s, bracket[0], bracket[1]);
  }
}
