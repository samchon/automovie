import type { IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { REFERENCE } from "./REFERENCE";

export function frames(
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain: readonly IAutoMovieHumanSegmentJoint[] = AutoMovieHumanF1Placing.CHAIN,
): IAutoMovieHumanF1Placement.IFrames {
  return pose === undefined && chain === AutoMovieHumanF1Placing.CHAIN
    ? REFERENCE
    : AutoMovieHumanSegmentFrame.world(
        chain,
        pose ?? ((): undefined => undefined),
      );
}
