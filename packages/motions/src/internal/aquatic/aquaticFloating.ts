import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";
import { prepareFixedSurfaceSwim } from "../surface-swim/prepareFixedSurfaceSwim";

/**
 * Float on the back at the entry location.
 */
export function aquaticFloating(
  context: IAutoMovieMotionHumanActionContext<Omit<AutoMovieMotionHumanAquatic.ISurfaceInPlace, "kind">>,
): IAutoMovieMotionHumanPrepared {
  return prepareFixedSurfaceSwim(context, "float");
}
