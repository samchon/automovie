import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieFitDigitDescent,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanClearanceSubjectsPerformerOf } from "../../compose/internal/humanClearanceSubjectsPerformerOf";
import { prepareAuthoredHumanTrunkPose } from "../../posture/internal/prepareAuthoredHumanTrunkPose";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";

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
  const pointOn: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  );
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
  function compare(shown: IAutoMovieResolvedBones): ITrunkHeadComparison {
    const other: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placePartner(shown);
    function posed(posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones {
      return bones(authored(posture, posture.joints));
    }
    function distance(skeleton: IAutoMovieResolvedBones): number {
      const own: readonly IAutoMovieMotionHumanColliders.IPlaced[] = place(
        skeleton,
      );
      let minimum: number = Infinity;
      for (const [i, a] of own.entries())
        for (const [j, b] of other.entries())
          for (const contact of pair[i]![j]!)
            minimum = Math.min(minimum, contact(a.pose, b.pose).distance);
      return minimum;
    }
    return {
      gap: (posture): number => distance(posed(posture)),
      fit: (posture, joints, target, separation, tolerance): IAutoMovieMotionHumanPosture => {
        const start: number[] = joints.flatMap((bone: AutoMovieHumanoidBone): readonly number[] =>
          posture.joints[bone] ?? [0, 0, 0],
        );
        function placeJoints(values: readonly number[]): IAutoMovieMotionHumanPosture {
          const set: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
          joints.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
            set[bone] = [values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!];
          });
          return { ...posture, joints: set };
        }
        // Keep the exact point as the primary task. The signed collider gap,
        // rather than facing alone, determines whether the heads can touch.
        const fit: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitDescent> =
          AutoMovieEngineKinematics.prepareFitDigitDescent(start.length, {
            project: (values: readonly number[]): number[] =>
              joints.flatMap((bone: AutoMovieHumanoidBone, i: number): number[] => {
                const angles: IAutoMovieJointPose = context.body.projection.values(
                  bone, values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!,
                );
                return [angles.flexion ?? 0, angles.abduction ?? 0, angles.twist ?? 0];
              }),
            read: (values: readonly number[]): ReturnType<IAutoMovieFitDigitDescent.IProps["read"]> => {
              const skeleton: IAutoMovieResolvedBones = posed(placeJoints(values));
              const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                pointOn(skeleton[AutoMovieEngineBoneIndex.head]!), target,
              );
              return {
                primary: [off.x, off.y, off.z],
                secondary: [Math.max(0, separation - distance(skeleton))],
              };
            },
            step: AutoMovieEngineRomTolerance,
            tolerance: () => tolerance,
          });
        return placeJoints(fit(start));
      },
    };
  }
  return {
    read: readPartner,
    frame: (shown: IAutoMovieResolvedBones): IAutoMovieRigidTransform =>
      surfaced(shown[AutoMovieEngineBoneIndex.head]!),
    compare,
  };
}

/** One bound film-time head reader and both consumers of a displayed sample. */
interface ITrunkHeadClearance {
  read: (film: number) => IAutoMovieResolvedBones;
  frame: (shown: IAutoMovieResolvedBones) => IAutoMovieRigidTransform;
  compare: (shown: IAutoMovieResolvedBones) => ITrunkHeadComparison;
}

interface ITrunkHeadComparison {
  gap(posture: IAutoMovieMotionHumanPosture): number;
  fit(
    posture: IAutoMovieMotionHumanPosture,
    joints: readonly AutoMovieHumanoidBone[],
    target: IAutoMovieVector3,
    separation: number,
    tolerance: number,
  ): IAutoMovieMotionHumanPosture;
}

type ShapeContact = ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact>;

function headSegments(
  colliders: IAutoMovieMotionHumanColliders.INeutral,
): readonly IAutoMovieMotionHumanColliders.ISegment[] {
  return colliders.segments.filter((part): boolean => part.bone === "head");
}
