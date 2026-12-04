import type { IAutoMovieLoftChain } from "@automovie/interface";

import type { V } from "./V";
import { normal } from "./normal";

export function outward(chain: IAutoMovieLoftChain, s: number, t: number): V {
  return normal(chain, s, t);
}
