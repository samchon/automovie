import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanSupportPatch } from "../../posture/internal/HumanSupportPatch";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanFootBones } from "../../posture/internal/humanFootBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanSupportPatchFrame } from "../../posture/internal/humanSupportPatchFrame";
import { humanSupportPatchPoint } from "../../posture/internal/humanSupportPatchPoint";
import { HUMAN_FIT_VARIABLES_BODY } from "../../posture/internal/HUMAN_FIT_VARIABLES_BODY";
import { humanBodyFitFit } from "../../posture/internal/HumanBodyFit";
import type { IAutoMovieHumanoidSurfaces } from "@automovie/interface";
import type { IAutoMovieHullEdge } from "@automovie/interface";

/*
 * Fit the requested mass displacement while preserving a support key's active
 * anchors. Only an unsupported centre starts a constrained fit. The selected
 * hips or lumbar variables and the joints of limbs pinned to their places are
 * the movable coordinates.
 */
export function prepareSupportCorrection(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  plan: Pick<IAutoMovieMotionHumanActionPlan, "duration"> &
    Pick<IAutoMovieMotionHumanActionPlan, "contacts">,
  pins: readonly AutoMovieHumanoidBone[] = [],
): IAutoMovieMotionHumanPrimitive["write"] {
  const relevant: IAutoMovieMotionHumanContactWindow[] = plan.contacts.filter(
    (c) =>
      HumanPhysics.intersects(
        window,
        c.from * plan.duration,
        c.to * plan.duration,
      ),
  );
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    [
      ...humanFootBones(body),
      ...pins,
      ...body.massModel.segments.map((s) => s.bone),
      ...relevant.map((c) => humanSupportPatchFrame(body, c).bone),
    ].filter(
(value: AutoMovieHumanoidBone, at: number, list: readonly AutoMovieHumanoidBone[]): boolean => list.indexOf(value) === at,
),
  );
  return (posture, seconds, _before, projection) => {
    const weight: number = HumanPhysics.weightAt(window, seconds);
    if (weight === 0) return posture;
    const share: number = seconds / plan.duration;
    const active: IAutoMovieMotionHumanContactWindow[] = relevant.filter(
      (c) => c.from <= share && share <= c.to,
    );
    const bearing: IAutoMovieMotionHumanContactWindow[] = active.filter(
      (c) =>
        c.load !== 0 &&
        (HumanContactWindow.BEARING.includes(c.kind) || c.load !== undefined),
    );
    if (bearing.length === 0) return posture;
    const model: IAutoMovieMotionHumanBody["massModel"] = body.massModel;
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveHumanPosture(body, posture);
    const bones: IAutoMovieResolvedBones = frames(solved.pose);
    const hull: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(
      bearing.flatMap((c) => HumanSupportPatch(body, bones, c)),
    );
    if (hull.length === 0) return posture;
    const centre: IAutoMovieVector3 =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(model, bones);
    if (hull.length >= 3 && AutoMovieEngineMath.pointInHull(centre, hull))
      return posture;
    const edge: IAutoMovieHullEdge =
      AutoMovieEngineMath.nearestHullEdge(centre, hull);
    const target: IAutoMovieVector3 =
      AutoMovieEngineMath.closestPointOnSegmentXZ(centre, edge.start, edge.end);
    const allowed: AutoMovieHumanoidBone[] = [...window.by === "trunk" ? ["spine"] : []];
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = active.map(
      (contact) => {
        const frame: IAutoMovieHumanoidSurfaces.IFrame =
          humanSupportPatchFrame(body, contact);
        for (const side of ["left", "right"] as const) {
          if (!contact.part.startsWith(side)) continue;
          if (contact.part.endsWith("Hand") || contact.part.endsWith("Arm")) {
            if (!allowed.includes(`${side}UpperArm`)) allowed.push(`${side}UpperArm`);
            if (!allowed.includes(`${side}LowerArm`)) allowed.push(`${side}LowerArm`);
            if (!allowed.includes(`${side}Hand`)) allowed.push(`${side}Hand`);
          } else if (window.by === "hips") {
            if (!allowed.includes(`${side}UpperLeg`)) allowed.push(`${side}UpperLeg`);
            if (!allowed.includes(`${side}LowerLeg`)) allowed.push(`${side}LowerLeg`);
            if (!allowed.includes(`${side}Foot`)) allowed.push(`${side}Foot`);
            if (!allowed.includes(`${side}Toes`)) allowed.push(`${side}Toes`);
          }
        }
        return {
          bone: frame.bone,
          point: frame.point,
          goal: humanSupportPatchPoint(body, bones, contact),
          ...(contact.part.endsWith("Foot") || contact.part.endsWith("Hand")
            ? { rotation: bones[AutoMovieEngineBoneIndex[frame.bone]]!.worldRotation }
            : {}),
        };
      },
    );
    for (const bone of pins) {
      for (const side of ["left", "right"] as const)
        if (bone === `${side}LowerLeg`) {
          if (!allowed.includes(`${side}UpperLeg`)) allowed.push(`${side}UpperLeg`);
          if (!allowed.includes(bone)) allowed.push(bone);
        }
      targets.push({ bone, goal: bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition });
    }
    const variables: IAutoMovieMotionHumanJacobian.IVariable[] =
      HUMAN_FIT_VARIABLES_BODY.filter((v) =>
        v.kind === "angle"
          ? allowed.includes(v.bone)
          : v.kind === "place" && window.by === "hips",
      );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of solved.pose.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    const fitted: IAutoMovieMotionHumanBodyFitTypes.IResult = humanBodyFitFit({
      body,
      posture: { ...posture, joints, limbs: {} },
      variables,
      targets,
      centre: {
        point: AutoMovieEngineVector3.lerp(centre, target, weight),
        axes: [
          { type: "axis", axis: "x" },
          { type: "axis", axis: "z" },
        ],
      },
    });
    if (!fitted.feasible)
      HumanPhysics.unsupported(
        window.by,
        "the requested mass displacement cannot retain the active support contacts and joint limits",
      );
    return fitted.posture;
  };
}
