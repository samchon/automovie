import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanContactFreedomMirrored } from "../../posture/internal/prepareHumanContactFreedomMirrored";
import { requireResolvedContactFreedom } from "./requireResolvedContactFreedom";

/** Bind the reflection once and admit each supplied freedom at its read. */
export function prepareResolvedContactFreedomMirror(
  flip: (direction: IAutoMovieVector3) => IAutoMovieVector3,
): (
  freedom: IAutoMovieMotionContactFreedom,
) => IAutoMovieMotionContactFreedom {
  const mirror: ReturnType<typeof prepareHumanContactFreedomMirrored> =
    prepareHumanContactFreedomMirrored(flip);
  return (
    freedom: IAutoMovieMotionContactFreedom,
  ): IAutoMovieMotionContactFreedom => {
    requireResolvedContactFreedom(freedom);
    return mirror(freedom);
  };
}
