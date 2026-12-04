import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareHumanContactFreedomHeld } from "../../posture/internal/prepareHumanContactFreedomHeld";
import { requireResolvedContactFreedom } from "./requireResolvedContactFreedom";

/** Admit limb-frame bounds before binding a rotation reader. */
export function prepareResolvedContactFreedomRotation(
  freedom?: IAutoMovieMotionContactFreedom,
): (
  asked: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
) => IAutoMovieQuaternion {
  requireResolvedContactFreedom(freedom);
  return prepareHumanContactFreedomHeld(freedom);
}
