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
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanFootBones } from "../../posture/internal/humanFootBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanSupportPatchFrame } from "../../posture/internal/humanSupportPatchFrame";
import { prepareHumanSupportPatchPoint } from "../../posture/internal/humanSupportPatchPoint";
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
  const intersects: ReturnType<typeof HumanPhysics.prepareIntersects> =
    HumanPhysics.prepareIntersects(window);
  const relevant: readonly IContact[] = plan.contacts
    .filter((c) => intersects(c.from * plan.duration, c.to * plan.duration))
    .map((c) => prepareContact(body, window, c));
  const held: readonly IPin[] = pins.map(preparePin);
  const frames: IHumanPoseBones = preparePoseBones(body, [
    ...humanFootBones(body),
    ...pins,
    ...body.massModel.segments.map((s) => s.bone),
    ...relevant.map(({ frame }: IContact) => frame.bone),
  ]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const weightAt: (t: number) => number =
    HumanPhysics.prepareWeightAt(window);
  const centreOf: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    );
  // The variables the window moves whatever bears: the selected lumbar joint or
  // the pelvis's place, and those of the pinned limbs.
  const base: readonly boolean[] = HUMAN_FIT_VARIABLES_BODY.map(
    (v: IAutoMovieMotionHumanJacobian.IVariable, i: number): boolean =>
      v.kind === "angle"
        ? (window.by === "trunk" && v.bone === "spine") ||
          held.some(({ moves }: IPin): boolean => moves[i]!)
        : v.kind === "place" && window.by === "hips",
  );
  return (posture, t, _before) => {
    const weight: number = weightAt(t);
    if (weight === 0) return posture;
    const ratio: number = t / plan.duration;
    const active: readonly IContact[] = relevant.filter(
      ({ contact, closes }: IContact): boolean =>
        contact.from <= ratio && (ratio < contact.to || closes),
    );
    const bearing: readonly IContact[] = active.filter(
      ({ bears }: IContact): boolean => bears,
    );
    if (bearing.length === 0) return posture;
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolve(posture);
    const bones: IAutoMovieResolvedBones = frames(solved.pose);
    const hull: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(
      bearing.flatMap(({ contact }: IContact): IAutoMovieVector3[] =>
        HumanSupportPatch(body, bones, contact),
      ),
    );
    if (hull.length === 0) return posture;
    const centre: IAutoMovieVector3 = centreOf(bones);
    if (hull.length >= 3 && AutoMovieEngineMath.pointInHull(centre, hull))
      return posture;
    const edge: IAutoMovieHullEdge = AutoMovieEngineMath.nearestHullEdge(
      centre,
      hull,
    );
    const target: IAutoMovieVector3 =
      AutoMovieEngineMath.closestPointOnSegmentXZ(centre, edge.start, edge.end);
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
      variables: HUMAN_FIT_VARIABLES_BODY.filter(
        (_: IAutoMovieMotionHumanJacobian.IVariable, i: number): boolean =>
          base[i]! || active.some(({ moves }: IContact): boolean => moves[i]!),
      ),
      targets: [
        ...active.map(({ target }: IContact) => target(bones)),
        ...held.map(({ target }: IPin) => target(bones)),
      ],
      centre: {
        point: AutoMovieEngineVector3.prepareLerp(centre, target)(weight),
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

/*
 * A contact window of the correction: whether its last instant is the plan's
 * own, whether it bears, the variables its limb lets move and its target on
 * posed bones.
 */
interface IContact {
  contact: IAutoMovieMotionHumanContactWindow;
  closes: boolean;
  bears: boolean;
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  moves: readonly boolean[];
  target: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget;
}

function prepareContact(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  contact: IAutoMovieMotionHumanContactWindow,
): IContact {
  const frame: IAutoMovieHumanoidSurfaces.IFrame = humanSupportPatchFrame(
    body,
    contact,
  );
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const goal: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    prepareHumanSupportPatchPoint(body, contact);
  const left: boolean = contact.part.startsWith("left");
  const sided: boolean = left || contact.part.startsWith("right");
  const arm: boolean =
    contact.part.endsWith("Hand") || contact.part.endsWith("Arm");
  const limb: readonly AutoMovieHumanoidBone[] = !sided
    ? []
    : arm
      ? left
        ? ["leftUpperArm", "leftLowerArm", "leftHand"]
        : ["rightUpperArm", "rightLowerArm", "rightHand"]
      : window.by === "hips"
        ? left
          ? ["leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes"]
          : ["rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes"]
        : [];
  return {
    contact,
    closes: contact.to >= 1,
    bears:
      contact.load !== 0 &&
      (contact.load !== undefined ||
        HumanContactWindow.BEARING.some(
          (kind: IAutoMovieMotionHumanContactWindow["kind"]): boolean =>
            kind === contact.kind,
        )),
    frame,
    moves: moving(limb),
    target:
      contact.part.endsWith("Foot") || contact.part.endsWith("Hand")
        ? (bones) => ({
            bone: frame.bone,
            point: frame.point,
            goal: goal(bones),
            rotation: bones[index]!.worldRotation,
          })
        : (bones) => ({
            bone: frame.bone,
            point: frame.point,
            goal: goal(bones),
          }),
  };
}

/*
 * A bone kept where it is: the variables its leg lets move and its target on
 * posed bones.
 */
interface IPin {
  moves: readonly boolean[];
  target: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget;
}

function preparePin(bone: AutoMovieHumanoidBone): IPin {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return {
    moves: moving(
      bone === "leftLowerLeg"
        ? ["leftUpperLeg", "leftLowerLeg"]
        : bone === "rightLowerLeg"
          ? ["rightUpperLeg", "rightLowerLeg"]
          : [],
    ),
    target: (bones) => ({ bone, goal: bones[index]!.worldPosition }),
  };
}

/*
 * Whether each of the body's variables is an angle of one of the bones.
 */
function moving(bones: readonly AutoMovieHumanoidBone[]): readonly boolean[] {
  return HUMAN_FIT_VARIABLES_BODY.map(
    (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
      v.kind === "angle" &&
      bones.some((bone: AutoMovieHumanoidBone): boolean => bone === v.bone),
  );
}
