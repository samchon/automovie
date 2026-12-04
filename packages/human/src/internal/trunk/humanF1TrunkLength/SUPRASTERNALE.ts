import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { FLOOR } from "./FLOOR";
import { TANGENT } from "./TANGENT";

export const SUPRASTERNALE: number = AutoMovieHumanSegmentFrame.dot(
  AutoMovieHumanSegmentFrame.sub(
    AutoMovieHumanF1Placement.frame("thorax").origin,
    FLOOR,
  ),
  TANGENT,
);
