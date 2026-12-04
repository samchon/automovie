import type { AutoMovieMatrix3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { matrix } from "./matrix";
import { columns } from "./columns";
import { multiplyVector } from "./multiplyVector";
import { transpose } from "./transpose";
import { scale } from "./scale";

export function inverse(
  frame: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  const m: AutoMovieMatrix3Tuple = transpose(matrix(frame));
  return columns(scale(multiplyVector(m, frame.origin), -1), m);
}
