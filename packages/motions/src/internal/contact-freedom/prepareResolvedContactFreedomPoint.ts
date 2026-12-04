import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanContactFreedomPoint } from "../../posture/internal/prepareHumanContactFreedomPoint";
import { requireResolvedContactFreedom } from "./requireResolvedContactFreedom";

/** Admit slide and roll limits before binding the reader for a world-space site. */
export function prepareResolvedContactFreedomPoint(
  site: IAutoMovieVector3,
  asked: IAutoMovieQuaternion | undefined,
  freedom?: IAutoMovieMotionContactFreedom,
): (
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  requireResolvedContactFreedom(freedom);
  return prepareHumanContactFreedomPoint(site, asked, freedom);
}
