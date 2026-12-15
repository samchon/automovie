import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { ILink } from "./ILink";

/**
 * Prepare the given articulations, normalised and held within their links'
 * limits. Articulations not one per link are refused.
 */
export function prepareHeld(
  links: readonly ILink[],
): (base: readonly IAutoMovieQuaternion[]) => IAutoMovieQuaternion[] {
  return (base: readonly IAutoMovieQuaternion[]): IAutoMovieQuaternion[] => {
    if (base.length !== links.length)
      throw new RangeError(
        "A chain solve needs at least one link and one articulation per link",
      );
    return base.map(
      (q: IAutoMovieQuaternion, i: number): IAutoMovieQuaternion =>
        links[i]!.project(AutoMovieCoreQuaternion.normalize(q)),
    );
  };
}
