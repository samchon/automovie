import type { IAutoMovieCountedGroup } from "@automovie/interface";

/**
 * One pair of contacts at the selected station. The first contribution exists
 * even at index zero. The compiler reports an absent station by its raw index.
 */
export function visorPinch<Body>(
  pinch: number,
  stations: readonly Body[],
): IAutoMovieCountedGroup<Body> {
  return {
    index: "visorStation",
    count: {
      name: "pinch",
      value: pinch,
      least: 0,
      most: stations.length - 1,
      reason: "The two pinches lie on a station of the visor outline.",
    },
    extra: 1,
    atFirst: stations[pinch],
  };
}
