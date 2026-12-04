import type { AutoMovieMatrix3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { ARTICULATED } from "./ARTICULATED";
import { BOUND } from "./BOUND";

export function NEUTRAL(name: string): AutoMovieMatrix3Tuple | undefined {
  return ARTICULATED.includes(name) && !BOUND.includes(name)
    ? AutoMovieHumanSegmentFrame.IDENTITY
    : undefined;
}
