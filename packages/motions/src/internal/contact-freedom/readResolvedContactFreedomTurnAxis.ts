import type { IAutoMovieMotionContactFreedom } from "@automovie/interface";

import { humanContactFreedomAxis } from "../../posture/internal/humanContactFreedomAxis";
import { requireResolvedContactFreedom } from "./requireResolvedContactFreedom";

/** Read the free turn after its axis has been placed in the limb. */
export function readResolvedContactFreedomTurnAxis(
  freedom?: IAutoMovieMotionContactFreedom,
): ReturnType<typeof humanContactFreedomAxis> {
  requireResolvedContactFreedom(freedom);
  return humanContactFreedomAxis(freedom);
}
