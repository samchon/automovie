import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { humanClearanceSubjectsPerformerOf } from "../../compose/internal/humanClearanceSubjectsPerformerOf";
import { prepareAuthoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/humanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/** Prepare the signed distance between the contacting head colliders at a key. */
export function prepareTrunkHeadClearance(
  context: IAutoMovieMotionHumanActionContext,
  region: IAutoMovieHumanoidSurfaces.IFrame,
  target: IAutoMovieMotionFrameTarget,
): ((seconds: number) => (posture: IAutoMovieMotionHumanPosture) => number) | undefined {
  if (
    region.bone !== "head" ||
    target.type !== "site" ||
    target.entity === undefined ||
    target.entity === context.subject
  )
    return undefined;
  const partner = humanClearanceSubjectsPerformerOf(context, target.entity);
  if (partner?.body.surfaces.regions[target.site as AutoMovieHumanoidRegion]?.bone !== "head")
    return undefined;
  const ours = headSegments(context.body.colliders);
  const theirs = headSegments(partner.body.colliders);
  if (ours.length === 0 || theirs.length === 0) return undefined;
  const place = prepareHumanColliderPlacementPlace(ours);
  const placePartner = prepareHumanColliderPlacementPlace(theirs);
  const bones = preparePoseBones(context.body, ["head"]);
  const authored = prepareAuthoredHumanTrunkPose(context.body);
  const readPartner = partner.prepareBones(["head"]);
  const pair = ours.map((own) =>
    theirs.map((other) =>
      own.shapes.flatMap((a: IAutoMoviePhysicalShape) =>
        other.shapes.map((b: IAutoMoviePhysicalShape): ShapeContact =>
          AutoMovieEnginePhysics.prepareShapePairContact(a, b),
        ),
      ),
    ),
  );
  return (seconds: number) => {
    const other: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placePartner(readPartner(context.offset + seconds));
    return (posture: IAutoMovieMotionHumanPosture): number => {
      const own: readonly IAutoMovieMotionHumanColliders.IPlaced[] = place(
        bones(authored(posture, posture.joints)),
      );
      let gap: number = Infinity;
      for (const [i, a] of own.entries())
        for (const [j, b] of other.entries())
          for (const contact of pair[i]![j]!)
            gap = Math.min(gap, contact(a.pose, b.pose).distance);
      return gap;
    };
  };
}

type ShapeContact = ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact>;

function headSegments(
  colliders: IAutoMovieMotionHumanColliders.INeutral,
): readonly IAutoMovieMotionHumanColliders.ISegment[] {
  return colliders.segments.filter((part): boolean => part.bone === "head");
}
