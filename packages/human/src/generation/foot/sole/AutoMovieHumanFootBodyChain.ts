import type {
  IAutoMovieHumanFootBody,
  IAutoMovieLoftChain,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanFootBodyChainOf } from "../../../internal/foot/foot-body-chain/humanFootBodyChainOf";

/**
 * The body's loft chain `foot.<side>`, from the web ring (station 0) to the
 * ankle ring, the leg's start: each layer the body's section at its station
 * with slopes by central differences, the side's reflection applied, and the
 * malleoli's relief windows on it. The ankle ring is horizontal at
 * `AutoMovieHumanFootPrior.PRIOR.ring` lateral malleolus heights, a fitted
 * constant kept until the ankle girth is solved at its own site.
 */
export namespace AutoMovieHumanFootBodyChain {
  /** The body's chain for a side. */
  export function of(
    body: IAutoMovieHumanFootBody.IBody,
    name: string,
    sign: 1 | -1,
    reliefs: IAutoMovieLoftRelief[],
  ): IAutoMovieLoftChain {
    return humanFootBodyChainOf(body, name, sign, reliefs);
  }
}
