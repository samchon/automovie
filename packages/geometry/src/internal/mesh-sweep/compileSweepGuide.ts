import type { IAutoMovieSweep } from "@automovie/interface";

import type {
  IAutoMovieCompileSweepGuideOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepGuideOutput";
import { compileSweepProfile } from "./compileSweepProfile";

/** Compile a guide's wrapped angle and positive radius profile. */
export function compileSweepGuide(
  guide: IAutoMovieSweep.IGuide,
  index: number,
): IAutoMovieCompileSweepGuideOutput {
  return {
    angle: ((guide.angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI),
    radius: compileSweepProfile(guide.radii, `sweep guide ${index}`),
  };
}
