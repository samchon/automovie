import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmMirror } from "../../posture/internal/HumanArmMirror";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";

/*
 * When both hands and feet take homologous, fully placed sites, transfer the
 * better supported side's clinical angles to the other. The translation fits
 * all four material sites in least squares. The whole-body solver independently
 * scores the candidate on the original constraints.
 */
export function prepareBilateralSupport(
  body: IAutoMovieMotionHumanBody,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
): Seed {
  const required: readonly IAutoMovieMotionHumanSupport.Part[] = [
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ];
  if (contacts.length !== required.length) return undefined;
  const partners: readonly IAutoMovieMotionHumanSupport.Part[] = contacts.map(
    (
      contact: IAutoMovieMotionHumanSupport.IContact,
    ): IAutoMovieMotionHumanSupport.Part => contact.part,
  );
  if (
    !required.every((part: IAutoMovieMotionHumanSupport.Part): boolean =>
      partners.includes(part),
    ) ||
    targets.some(
      (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
        t.on !== undefined || (t.axes !== undefined && t.axes.length !== 3),
    )
  )
    return undefined;
  const forward: IAutoMovieVector3 = humanFrameForward(from.yaw);
  const across: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  const targetAt: TargetAt = (
    part: IAutoMovieMotionHumanSupport.Part,
  ): IAutoMovieVector3 =>
    targets[
      contacts.findIndex(
        (c: IAutoMovieMotionHumanSupport.IContact): boolean => c.part === part,
      )
    ]!.goal;
  const hand: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    targetAt("leftHand"),
    targetAt("rightHand"),
    0.5,
  );
  const foot: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    targetAt("leftFoot"),
    targetAt("rightFoot"),
    0.5,
  );
  // The longest component path has three midpoint operations, one
  // subtraction, one projection product and two dot-product additions.
  // Include the initial rounding of the supplied world coordinate.
  const tolerance: number =
    Number.EPSILON *
    (1 +
      AutoMovieEngineVector3.length(hand) +
      AutoMovieEngineVector3.length(foot)) *
    8;
  if (
    Math.abs(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(hand, foot),
        across,
      ),
    ) > tolerance
  )
    return undefined;
  for (const suffix of ["Hand", "Foot"] as const) {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      targetAt(`left${suffix}`),
      targetAt(`right${suffix}`),
    );
    if (
      Math.abs(span.y) > tolerance ||
      Math.abs(AutoMovieEngineVector3.dot(span, forward)) > tolerance
    )
      return undefined;
  }
  const names: readonly AutoMovieHumanoidBone[] = targets
    .map(
      (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): AutoMovieHumanoidBone =>
        t.bone,
    )
    .filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
  const prior: IAutoMoviePose = resolveHumanPosture(body, from).pose;
  const frames: Frames = poseBones(body, prior, names);
  const errors: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  for (const [i, t] of targets.entries()) {
    const delta: IAutoMovieVector3 = error(frames, t);
    errors[contacts[i]!.part.startsWith("left") ? "left" : "right"] +=
      AutoMovieEngineVector3.dot(delta, delta);
  }
  const side: AutoMovieHumanSide =
    errors.left <= errors.right ? "left" : "right";
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of prior.joints) {
    const angles: Angles = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
    if (joint.bone.startsWith(side)) {
      joints[joint.bone] = angles;
      joints[HumanArmMirror.opposite(joint.bone)] = angles;
    } else if (
      !joint.bone.startsWith("left") &&
      !joint.bone.startsWith("right")
    )
      joints[joint.bone] = [angles[0], 0, 0];
  }
  const candidate: IAutoMovieMotionHumanPosture = {
    ...from,
    roll: 0,
    joints,
    limbs: {},
  };
  const paired: Frames = poseBones(
    body,
    resolveHumanPosture(body, candidate).pose,
    names,
  );
  const shift: IAutoMovieVector3 = targets.reduce(
    (
      sum: IAutoMovieVector3,
      t: IAutoMovieMotionHumanBodyFitTypes.ITarget,
    ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, error(paired, t)),
    { x: 0, y: 0, z: 0 },
  );
  return {
    ...candidate,
    root: AutoMovieEngineVector3.addScaled(
      candidate.root,
      shift,
      1 / targets.length,
    ),
  };
}
type Seed = IAutoMovieMotionHumanPosture | undefined;
type Frames = IAutoMovieResolvedBones;
type TargetAt = (part: IAutoMovieMotionHumanSupport.Part) => IAutoMovieVector3;

type Angles = NonNullable<IAutoMovieMotionHumanPosture["joints"]["hips"]>;

/*
 * World displacement of the named material point to its actual goal.
 */
function error(
  bones: Frames,
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
): IAutoMovieVector3 {
  const bone: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[target.bone]]!;
  const point: IAutoMovieVector3 =
    target.point === undefined
      ? bone.worldPosition
      : AutoMovieEngineVector3.add(
          bone.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            bone.worldRotation,
            target.point,
          ),
        );
  return AutoMovieEngineVector3.subtract(target.goal, point);
}
