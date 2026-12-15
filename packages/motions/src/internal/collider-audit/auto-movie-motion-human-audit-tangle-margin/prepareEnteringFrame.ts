import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCentre as autoMovieMotionHumanAuditTangleModelPrepareCentre } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareCentre";
import type { Centre } from "./Centre";
import type { EnteringFrame as AutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./EnteringFrame";
import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./IEnteringFrame";

/**
 * Compute bounds once per placement, as FCL computes an object's world AABB
 * in CollisionObject::computeAABB and reuses it through getAABB.
 */
export function prepareEnteringFrame(
  model: Pick<IAutoMovieMotionHumanAuditTangleModel.IModel, "parts">,
): AutoMovieMotionHumanAuditTangleMarginEnteringFrame {
  const centred: readonly Centre[] = model.parts.map(
    autoMovieMotionHumanAuditTangleModelPrepareCentre,
  );
  return (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IAutoMovieMotionHumanAuditTangleMarginEnteringFrame => ({
    placed,
    centres: placed.map(
      (
        p: IAutoMovieMotionHumanColliders.IPlaced,
        i: number,
      ): IAutoMovieVector3 => centred[i]!(p),
    ),
  });
}
