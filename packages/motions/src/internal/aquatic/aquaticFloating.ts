import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { prepareFixedSurfaceSwim } from "../surface-swim/prepareFixedSurfaceSwim";

import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";

/**
 * Float on the back at the entry location.
 */
export function aquaticFloating(
  context: IAutoMovieMotionHumanActionContext<Omit<AutoMovieMotionHumanAquatic.ISurfaceInPlace, "kind">>,
): IAutoMovieMotionHumanPrepared {
  return prepareFixedSurfaceSwim(context, "float");
}
