import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanContactFreedomResidual } from "../../posture/internal/humanContactFreedomResidual";
import { requireResolvedContactFreedom } from "./requireResolvedContactFreedom";

/** Read constrained axes after any world-space frame has been resolved. */
export function readResolvedContactFreedomResidualAxes(
  freedom?: IAutoMovieMotionContactFreedom,
): readonly IAutoMovieVector3[] | undefined {
  requireResolvedContactFreedom(freedom);
  return humanContactFreedomResidual(freedom);
}
