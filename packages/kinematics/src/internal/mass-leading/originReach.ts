import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { WORLD } from "../frame-moving/WORLD";
import type { IPasses } from "../leg-solving/IPasses";
import { chainBounds } from "../reach/chainBounds";

/**
 * Read how far the origin of a link can get from the origin of another one in any pose, metres.
 *
 * It is infinite where nothing bounds a joint between them.
 *
 * @param from Number of the link from which it is asked.
 * @returns A reader by the number of the other link.
 */
export function originReach(
  { boundReach }: Pick<IPasses, "boundReach">,
  rig: IAutoMovieResolvedRig,
  from: number,
): (link: number) => number {
  if (boundReach === AutoMovieKinematicsReach.bound) {
    const bounds: Float64Array = chainBounds(rig, from);
    return (link) => bounds[link]!;
  }
  const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  return (link) => {
    const bound: IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> = boundReach({
      rig,
      from: { link: from, transform: WORLD.at },
      to: { link, transform: WORLD.at },
      free: null,
      values,
    });
    return bound.success ? bound.value.most : Infinity;
  };
}
