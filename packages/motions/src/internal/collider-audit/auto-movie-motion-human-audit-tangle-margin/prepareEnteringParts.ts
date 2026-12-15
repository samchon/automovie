import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCentre } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareCentre";
import type { Centre } from "./Centre";
import type { EnteringFrame } from "./EnteringFrame";
import type { IEnteringFrame } from "./IEnteringFrame";

/**
 * Compute bounds once per placement, as FCL computes an object's world AABB
 * in CollisionObject::computeAABB and reuses it through getAABB.
 */
export function prepareEnteringParts(
  parts: readonly IAutoMovieMotionHumanAuditTangleModel.IPart[],
): EnteringFrame {
  const centred: readonly Centre[] = parts.map(
    prepareCentre,
  );
  return (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IEnteringFrame => ({
    placed,
    centres: placed.map(
      (
        p: IAutoMovieMotionHumanColliders.IPlaced,
        i: number,
      ): IAutoMovieVector3 => centred[i]!(p),
    ),
  });
}
