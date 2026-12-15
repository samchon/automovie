import type {
  IAutoMovieHumanFootToeSpan,
  IAutoMovieHumanNailWindow,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanFootToeChainNail } from "../../../internal/digit/foot-toe-chain/humanFootToeChainNail";
import { humanFootToeChainOf } from "../../../internal/digit/foot-toe-chain/humanFootToeChainOf";

/**
 * A toe's loft chain: its sections ({@link AutoMovieHumanFootToeSection})
 * square to its line, from the tip up, at the toe's own stations
 * ({@link AutoMovieHumanFootToeStations}); the plane's normal points toward the
 * root, the side's reflection applied by {@link AutoMovieHumanFootReflection}.
 */
export namespace AutoMovieHumanFootToeChain {
  /** A toe's chain for a side. */
  export function of(
    t: IAutoMovieHumanFootToeSpan.IToe,
    name: string,
    sign: 1 | -1,
  ): IAutoMovieLoftChain {
    return humanFootToeChainOf(t, name, sign);
  }

  /**
   * A toe's nail plate on its chain: the chain's station is the length back
   * from the cap, and the plate lies on the section's dorsal side, its `up`.
   *
   * @param t The toe's span.
   * @param name The toe chain's name for the side.
   * @param sign 1 for the left side, -1 for the right.
   */
  export function nail(
    t: IAutoMovieHumanFootToeSpan.IToe,
    name: string,
    sign: 1 | -1,
  ): IAutoMovieHumanNailWindow {
    return humanFootToeChainNail(t, name, sign);
  }
}
