import type { AutoMovieVector3Tuple, IAutoMovieHumanJointTransition } from "@automovie/interface";

import { evaluate } from "./evaluate";
import { dot } from "./dot";

export function half(
  sectors: IAutoMovieHumanJointTransition.ISectors,
  r: AutoMovieVector3Tuple,
): number {
  const phi: number = Math.atan2(dot(r, sectors.v), dot(r, sectors.u));
  return Math.min(
    sectors.most,
    Math.max(sectors.least, evaluate(sectors.terms, phi)),
  );
}
