import type {
  IAutoMovieLoftCapSource,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieEngineLoftCapSource } from "../../../geometry/AutoMovieEngineLoftCapSource";
import { AutoMovieEngineLoftFrameSource } from "../../../geometry/AutoMovieEngineLoftFrameSource";
import { readLoftChainLayerBracket } from "./readLoftChainLayerBracket";

/**
 * Read a chain's section frame at a station, from its cap axis past the layers.
 */
export function readLoftChainFrame(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieLoftSectionFrame {
  const cap: IAutoMovieLoftCapSource.ISource | null =
    AutoMovieEngineLoftCapSource.at(chain, s);
  if (cap !== null) return cap.axis.at(s);
  const [lo, hi]: [number, number] = readLoftChainLayerBracket(chain, s);
  return AutoMovieEngineLoftFrameSource.frame(chain, s, lo, hi);
}
