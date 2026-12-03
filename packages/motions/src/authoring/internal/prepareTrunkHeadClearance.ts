import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanClearanceSubjectsPerformerOf } from "../../compose/internal/humanClearanceSubjectsPerformerOf";
import { prepareAuthoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/humanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { humanFrameScope } from "./humanFrameScope";

/** Bind the displayed head used for both the site and signed clearance. */
export function prepareTrunkHeadClearance(
  context: IAutoMovieMotionHumanActionContext,
  region: IAutoMovieHumanoidSurfaces.IFrame,
  target: IAutoMovieMotionFrameTarget,
): ITrunkHeadClearance | undefined {
  if (
    region.bone !== "head" ||
    target.type !== "site" ||
    target.entity === undefined ||
    target.entity === context.subject
  )
    return undefined;
  const partner = humanClearanceSubjectsPerformerOf(context, target.entity);
  if (partner === undefined) return undefined;
  const site: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    partner.body.surfaces.regions[target.site as AutoMovieHumanoidRegion];
  if (site?.bone !== "head") return undefined;
  const ours = headSegments(context.body.colliders);
  const theirs = headSegments(partner.body.colliders);
  if (ours.length === 0 || theirs.length === 0) return undefined;
  const place = prepareHumanColliderPlacementPlace(ours);
  const placePartner = prepareHumanColliderPlacementPlace(theirs);
  const bones = preparePoseBones(context.body, ["head"]);
  const authored = prepareAuthoredHumanTrunkPose(context.body);
  const readPartner: ITrunkHeadClearance["read"] =
    partner.prepareBones(["head"]);
  const surfaced: ReturnType<typeof humanFrameScope.prepareSurfaced> =
    humanFrameScope.prepareSurfaced(site);
  const pair = ours.map((own) =>
    theirs.map((other) =>
      own.shapes.flatMap((a: IAutoMoviePhysicalShape) =>
        other.shapes.map((b: IAutoMoviePhysicalShape): ShapeContact =>
          AutoMovieEnginePhysics.prepareShapePairContact(a, b),
        ),
      ),
    ),
  );
  function gap(
    shown: IAutoMovieResolvedBones,
  ): (posture: IAutoMovieMotionHumanPosture) => number {
    const other: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placePartner(shown);
    return (posture: IAutoMovieMotionHumanPosture): number => {
      const own: readonly IAutoMovieMotionHumanColliders.IPlaced[] = place(
        bones(authored(posture, posture.joints)),
      );
      let minimum: number = Infinity;
      for (const [i, a] of own.entries())
        for (const [j, b] of other.entries())
          for (const contact of pair[i]![j]!)
            minimum = Math.min(minimum, contact(a.pose, b.pose).distance);
      return minimum;
    };
  }
  return {
    read: readPartner,
    frame: (shown: IAutoMovieResolvedBones): IAutoMovieRigidTransform =>
      surfaced(shown[AutoMovieEngineBoneIndex.head]!),
    gap,
  };
}

/** One bound film-time head reader and both consumers of a displayed sample. */
interface ITrunkHeadClearance {
  read: (film: number) => IAutoMovieResolvedBones;
  frame: (shown: IAutoMovieResolvedBones) => IAutoMovieRigidTransform;
  gap: (
    shown: IAutoMovieResolvedBones,
  ) => (posture: IAutoMovieMotionHumanPosture) => number;
}

type ShapeContact = ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact>;

function headSegments(
  colliders: IAutoMovieMotionHumanColliders.INeutral,
): readonly IAutoMovieMotionHumanColliders.ISegment[] {
  return colliders.segments.filter((part): boolean => part.bone === "head");
}
