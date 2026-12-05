import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanHandAxes } from "./IHumanHandAxes";

/**
 * The six local unit axes of a hand, mirrored about the performer's
 * centreline by its side: a left hand's `out` is +X, a right hand's -X.
 */
export function readHumanHandAxes(side: AutoMovieHumanSide): IHumanHandAxes {
  const sign: number = side === "left" ? 1 : -1;
  return {
    out: { x: sign, y: 0, z: 0 },
    in: { x: -sign, y: 0, z: 0 },
    up: { x: 0, y: 1, z: 0 },
    down: { x: 0, y: -1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    back: { x: 0, y: 0, z: -1 },
  };
}
