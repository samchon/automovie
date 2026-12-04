import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { sub } from "./sub";
import { fromZX } from "./fromZX";

export function eye(globe: AutoMovieVector3Tuple, endocanthion: AutoMovieVector3Tuple, exocanthion: AutoMovieVector3Tuple, forward: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
  return fromZX(globe, sub(exocanthion, endocanthion), forward);
}
