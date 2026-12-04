import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { FLOOR } from "./FLOOR";

export const TANGENT: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
  AutoMovieHumanSegmentFrame.sub(
    AutoMovieHumanF1Placement.point("axisCrown"),
    FLOOR,
  ),
);
