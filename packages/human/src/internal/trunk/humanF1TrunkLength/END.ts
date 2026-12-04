import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

import { FLOOR } from "./FLOOR";

export const END: number = AutoMovieHumanPathRuns.length([
  FLOOR,
  AutoMovieHumanF1Placement.point("axisCrown"),
]);
