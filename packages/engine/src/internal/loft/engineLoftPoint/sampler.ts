import type {
  IAutoMovieLoftChain,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { present } from "../engineLoftSection/present";
import { readLoftChainLayerBracket } from "../loftChainSampling/readLoftChainLayerBracket";
import { lazy } from "./lazy";
import { whole } from "./whole";

/**
 * Prepare a reader of a loft chain's world points at one station.
 *
 * A coefficient-only spline chain reads its controls lazily.
 */
export function sampler(
  chain: IAutoMovieLoftChain,
  s: number,
): (t: number) => [number, number, number] {
  if (chain.solid !== undefined) {
    readLoftChainLayerBracket(chain, s);
    const surface: IAutoMovieSolidSurface = chain.solid.surface;
    return (t: number): [number, number, number] =>
      surface.point?.(s, t) ?? surface.jet(s, t).p;
  }
  return chain.basis === "spline" && !present(chain)
    ? lazy(chain, s)
    : whole(chain, s);
}
