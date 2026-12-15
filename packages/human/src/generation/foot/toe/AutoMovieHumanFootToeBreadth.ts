import type { IAutoMovieHumanFootToeBreadth } from "@automovie/interface";

import { humanFootToeBreadthOf } from "../../../internal/digit/foot-toe-breadth/humanFootToeBreadthOf";

/**
 * A toe's breadth along its line, composed of its parts: the shaft
 * ({@link AutoMovieHumanFootToeShaft}) tapered by the digit span law
 * ({@link AutoMovieHumanFootToeTaper}), the root's flare
 * ({@link AutoMovieHumanFootToeRootFlare}), the pulp's widening
 * ({@link AutoMovieHumanFootToePulp}) and the neighbours' spacing
 * ({@link AutoMovieHumanFootToeSpacing}); the toe's own half breadth is their
 * product, the half breadth the spacing's limit of it.
 */
export namespace AutoMovieHumanFootToeBreadth {
  /** A toe's breadth. */
  export function of(
    input: IAutoMovieHumanFootToeBreadth.IInput,
  ): IAutoMovieHumanFootToeBreadth.IBreadth {
    return humanFootToeBreadthOf(input);
  }
}
