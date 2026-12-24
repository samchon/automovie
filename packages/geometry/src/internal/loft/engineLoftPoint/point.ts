import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import { withSectionReading } from "../withSectionReading";
import { sampler } from "./sampler";

/** Read a loft chain's world point at a station and phase. */
export function point(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  return withSectionReading(
    sampler(chain, s),
    (read: IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>) => read(t),
  );
}
