import type { IAutoMovieLoftChain } from "@automovie/interface";

import { sampler } from "./sampler";

export function point(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): [number, number, number] {
  return sampler(chain, s)(t);
}
