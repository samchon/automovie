import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { group as autoMovieMotionHumanAuditTangleModelGroup } from "../../../body-kinematics/auto-movie-motion-human-audit-tangle-model/group";
import { prepareHumanColliderPlacement } from "../../../collider-placement/prepareHumanColliderPlacement";

/**
 * The tangle model's own hand and digit probes in the wrist's frame.
 */
export function probes(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  name: "leftHand" | "rightHand",
  hand: number,
): IAutoMovieVector3[] {
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    bones[hand]!,
  );
  const relative = AutoMovieEngineRigidTransform.prepareRelative(wrist);
  return prepareHumanColliderPlacement(body)(bones).flatMap(
    (
      part: IAutoMovieMotionHumanColliders.IPlaced,
      i: number,
    ): IAutoMovieVector3[] => {
      if (autoMovieMotionHumanAuditTangleModelGroup(part.bone) !== name)
        return [];
      const local: IAutoMovieRigidTransform = relative(part.pose);
      const model: IAutoMovieMotionHumanAuditTangleModel.IPart =
        body.tangle.parts[i]!;
      return model.probes.map(AutoMovieEngineRigidTransform.preparePoint(local));
    },
  );
}
