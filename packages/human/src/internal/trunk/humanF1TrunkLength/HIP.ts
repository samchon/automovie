import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { FLOOR } from "./FLOOR";
import { TANGENT } from "./TANGENT";

export const HIP: number = AutoMovieHumanSegmentFrame.dot(
  AutoMovieHumanSegmentFrame.sub(
    AutoMovieHumanF1Placement.frame("pelvis").origin,
    FLOOR,
  ),
  TANGENT,
);
