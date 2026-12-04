import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

export function joints(): IAutoMovieHumanSegmentJoint[] {
  return AutoMovieHumanF1Placing.CHAIN;
}
