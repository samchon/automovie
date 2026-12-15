import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
} from "@automovie/interface";

import { sampler } from "./sampler";

/** Read a jet-carrying chain's jet at a chart point. */
export function at(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieResult<IAutoMovieLoftSurfaceJet, IAutoMovieGeometryError, null> {
  const reader: ReturnType<typeof sampler> = sampler(chain, s);
  return reader.success ? reader.value(t) : reader;
}
