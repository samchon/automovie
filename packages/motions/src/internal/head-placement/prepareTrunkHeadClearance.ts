import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCorePhysics,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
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

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { humanClearanceSubjectsPerformerOf } from "../pose-clearance/humanClearanceSubjectsPerformerOf";
import { prepareHumanBoneSurfaceFrame } from "../reference-frames/prepareHumanBoneSurfaceFrame";
import { prepareAuthoredHumanTrunkPose } from "../trunk-pose/prepareAuthoredHumanTrunkPose";
import type { ITrunkHeadClearance } from "./ITrunkHeadClearance";
import type { ITrunkHeadComparison } from "./ITrunkHeadComparison";
import type { ShapeContact } from "./ShapeContact";
import { headSegments } from "./headSegments";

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
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  );
  const readPartner: ITrunkHeadClearance["read"] =
    partner.prepareBones(["head"]);
  const surfaced: ReturnType<typeof prepareHumanBoneSurfaceFrame> =
    prepareHumanBoneSurfaceFrame(site);
  const pair = ours.map((own) =>
    theirs.map((other) =>
      own.shapes.flatMap((a: IAutoMoviePhysicalShape) =>
        other.shapes.map((b: IAutoMoviePhysicalShape): ShapeContact =>
          AutoMovieCorePhysics.prepareShapePairContact(a, b),
        ),
      ),
    ),
  );
  function compare(shown: IAutoMovieResolvedBones): ITrunkHeadComparison {
    const other: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placePartner(shown);
    function posed(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieResolvedBones {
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
      fit: (
        posture,
        joints,
        target,
        separation,
        tolerance,
      ): IAutoMovieMotionHumanPosture => {
        const start: number[] = joints.flatMap((
          bone: AutoMovieHumanoidBone,
        ): readonly number[] =>
          posture.joints[bone] ?? [0, 0, 0],
        );
        function placeJoints(
          values: readonly number[],
        ): IAutoMovieMotionHumanPosture {
          const set: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
          joints.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
            set[bone] = [values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!];
          });
          return { ...posture, joints: set };
        }
        // Keep the exact point as the primary task. The signed collider gap,
        // rather than facing alone, determines whether the heads can touch.
        const fit: ReturnType<typeof AutoMovieCoreKinematics.prepareFitDigitDescent> =
          AutoMovieCoreKinematics.prepareFitDigitDescent(start.length, {
            project: (values: readonly number[]): number[] =>
              joints.flatMap((
                bone: AutoMovieHumanoidBone,
                i: number,
              ): number[] => {
                const angles: IAutoMovieJointPose = context.body.projection.values(
                  bone, values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!,
                );
                return [angles.flexion ?? 0, angles.abduction ?? 0, angles.twist ?? 0];
              }),
            read: (
              values: readonly number[],
            ): ReturnType<IAutoMovieFitDigitDescent.IProps["read"]> => {
              const skeleton: IAutoMovieResolvedBones = posed(placeJoints(values));
              const off: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
                pointOn(skeleton[AutoMovieCoreBoneIndex.head]!), target,
              );
              return {
                primary: [off.x, off.y, off.z],
                secondary: [Math.max(0, separation - distance(skeleton))],
              };
            },
            step: AutoMovieCoreRomTolerance,
            tolerance: () => tolerance,
          });
        return placeJoints(fit(start));
      },
    };
  }
  return {
    read: readPartner,
    frame: (shown: IAutoMovieResolvedBones): IAutoMovieRigidTransform =>
      surfaced(shown[AutoMovieCoreBoneIndex.head]!),
    compare,
  };
}
