import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

import { sided } from "../../social-act/sided";

/** Where a sole stands as the set is entered. */
export function entered(
  side: AutoMovieHumanSide,
): IAutoMovieMotionFrameTargetSite {
  return { type: "site", site: sided("sole", side) };
}
