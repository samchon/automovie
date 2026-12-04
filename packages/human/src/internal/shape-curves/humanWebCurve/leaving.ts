import type { AutoMovieVector3Tuple, IAutoMovieArcLengthJet } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

import { H } from "./H";

export function leaving(
  on: AutoMovieVector3Tuple,
  inner: AutoMovieVector3Tuple,
  deep: AutoMovieVector3Tuple,
  sense: number,
): IAutoMovieArcLengthJet {
  const d1: AutoMovieVector3Tuple = [0, 1, 2].map(
    (k: number): number =>
      (sense * (-3 * on[k]! + 4 * inner[k]! - deep[k]!)) / (2 * H),
  ) as AutoMovieVector3Tuple;
  const d2: AutoMovieVector3Tuple = [0, 1, 2].map(
    (k: number): number => (on[k]! - 2 * inner[k]! + deep[k]!) / (H * H),
  ) as AutoMovieVector3Tuple;
  return AutoMovieHumanSeam.publish(on, d1, d2);
}
