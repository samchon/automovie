import type { IAutoMovieLoftChain } from "@automovie/interface";

import { sampler } from "./sampler";

/** Read a loft chain's world point at a station and phase. */
export function point(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): [number, number, number] {
  return sampler(chain, s)(t);
}
