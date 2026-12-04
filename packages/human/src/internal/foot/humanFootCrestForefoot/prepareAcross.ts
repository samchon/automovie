import { AutoMovieHumanMonotoneCubic } from "../../../lofting/AutoMovieHumanMonotoneCubic";

import { KNOTS } from "./types/KNOTS";

export function prepareAcross(): (a: number) => number {
  return AutoMovieHumanMonotoneCubic.prepareInterpolate(
    KNOTS.map((q: readonly [number, number, number]): [number, number] => [
      q[0],
      q[1],
    ]),
  );
}
