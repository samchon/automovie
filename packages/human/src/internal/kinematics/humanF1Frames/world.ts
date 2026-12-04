import type { IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { joints } from "./joints";

export function world(
  pose: IAutoMovieHumanF1Placement.IPose,
): Map<string, IAutoMovieHumanSegmentFrame> {
  return AutoMovieHumanSegmentFrame.world(joints(), pose);
}
