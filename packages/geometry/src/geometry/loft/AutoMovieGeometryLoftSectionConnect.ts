import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import * as implementation from "../../internal/loft/engineLoftSectionConnect";
import type { IAutoMovieFamily } from "../construction/IAutoMovieFamily";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionConnect } from "./IAutoMovieLoftSectionConnect";

/** Complete generating laws for the one span changed by continuation. */
export namespace AutoMovieGeometryLoftSectionConnect {
  /** Capture the actual complete family at a regular station, oriented once. */
  export function capture(
    chain: IAutoMovieLoftChain,
    station: number,
    sign: 1 | -1 = 1,
  ): IAutoMovieResult<IAutoMovieFamily, IAutoMovieGeometryError, null> {
    return implementation.capture(chain, station, sign);
  }

  /**
   * Publish complete changed-span laws after kept/transformed endpoint rows
   * exist.
   */
  export function finish(
    chain: IAutoMovieLoftChain,
  ): IAutoMovieResult<IAutoMovieLoftChain, IAutoMovieGeometryError, null> {
    return implementation.finish(chain);
  }

  /** The declared changed-span law at a station, or genuine absence. */
  export function active(
    chain: IAutoMovieLoftChain,
    station: number,
  ): IAutoMovieResult<IAutoMovieLoftSectionConnect.ISpan | null, IAutoMovieGeometryError, null> {
    return implementation.active(chain, station);
  }

  /** Physical station bounds of a declared generating law. */
  export function bounds(
    span: IAutoMovieLoftSectionConnect.ISpan,
  ): readonly [number, number] {
    return implementation.bounds(span);
  }
}
