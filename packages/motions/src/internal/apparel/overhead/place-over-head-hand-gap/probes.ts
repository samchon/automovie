import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../../../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "../../../collider-placement/prepareHumanColliderPlacementPlace";
import type { IOverheadHandDemand } from "./IOverheadHandDemand";

/** Keep each probe on its original part even when a posed digit is absent. */
export function probes(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  hand: IOverheadHandDemand,
): IAutoMovieVector3[] {
  const wrist: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.bone(
    bones[AutoMovieCoreBoneIndex[hand.wrist]]!,
  );
  const relative: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> =
    AutoMovieCoreRigidTransform.prepareRelative(wrist);
  const placed: IHumanColliderPlacementPlaced<number>[] =
    prepareHumanColliderPlacementPlace(
      hand.segments,
      (_: IAutoMovieMotionHumanColliders.ISegment, index: number): number =>
        hand.indices[index]!,
    )(bones);
  return placed.flatMap(
    (part: IHumanColliderPlacementPlaced<number>): IAutoMovieVector3[] => {
      const local: IAutoMovieRigidTransform = relative(part.pose);
      const model: IAutoMovieMotionHumanAuditTangleModel.IPart =
        body.tangle.parts[part.prepared]!;
      return model.probes.map(AutoMovieCoreRigidTransform.preparePoint(local));
    },
  );
}
