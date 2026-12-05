import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { prepareFixedSurfaceSwim } from "../surface-swim/prepareFixedSurfaceSwim";

import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";

/**
 * Tread water upright at the entry location.
 */
export function aquaticTreadWater(
  context: IAutoMovieMotionHumanActionContext<Omit<AutoMovieMotionHumanAquatic.ISurfaceInPlace, "kind">>,
): IAutoMovieMotionHumanPrepared {
  return prepareFixedSurfaceSwim(context, "treadWater");
}
