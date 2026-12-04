import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

export function unit(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return AutoMovieHumanSegmentFrame.scale(
    v,
    1 / Math.hypot(v[0], v[1], v[2]),
  );
}
