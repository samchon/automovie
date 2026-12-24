import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";

/**
 * The thin round wall of a lampshade or a lamp's globe, open at both ends, from
 * its foot at the part's origin up along `+Y`.
 */
export function shadeWall<D extends string>(
  foot: Bind<D>,
  top: Bind<D>,
  height: Bind<D>,
  wall: Bind<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube, D> {
  return {
    type: "tube",
    stations: [
      { y: 0, outer: foot, inner: difference(foot, wall) },
      { y: height, outer: top, inner: difference(top, wall) },
    ],
    segments: SECTORS,
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/**
 * Flat sectors of a shade or globe. A multiple of twelve sets a corner on each
 * axis and at each third of the circle, where a carrying wire meets it.
 */
const SECTORS: number = 48;
