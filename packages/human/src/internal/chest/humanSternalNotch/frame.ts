import type { IAutoMovieHumanSternalNotch, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { AutoMovieHumanSternalNotchProfile } from "../../../generation/AutoMovieHumanSternalNotchProfile";
import { AutoMovieHumanTrunkFeatureFrame } from "../../../generation/AutoMovieHumanTrunkFeatureFrame";

import { CLEARANCE } from "./CLEARANCE";

export function frame(
  neck: number,
  front: IAutoMovieHumanSternalNotch.FrameFront,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  const y: number =
    neck - CLEARANCE - AutoMovieHumanSternalNotchProfile.UPPER;

  return AutoMovieHumanTrunkFeatureFrame.midline(y, front(y), "front");
}
