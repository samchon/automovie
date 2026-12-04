import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanAirborneShape,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareAssembleHumanPosture } from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareOmitHumanLimbs } from "../../posture/internal/prepareOmitHumanLimbs";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { AirborneShapeBlend } from "./AirborneShapeBlend";
import { AIRBORNE_SHAPE_ANGLES } from "./AIRBORNE_SHAPE_ANGLES";

/*
 * A shape as a layer.
 * Parameter shape: The shape.
 * Returns: The layer, named after the shape; it claims the legs or the arms
 * it shapes and reads the person's body from its context.
 */
export function prepareAirborneShapeLayer(
  shape: IAutoMovieMotionHumanAirborneShape.Shape,
): IAirborneShapeLayer {
  const definition: IAirborneShapeDefinition = prepareAirborneShape(shape);
  return {
    name: shape,
    channels: definition.channels,
    blend: definition.blend,
    lend: definition.blend,
    apply: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      context: IAutoMovieMotionHumanLayer.IContext,
    ): IAutoMovieMotionHumanPosture =>
      definition.blend(posture, t, context, 1),
  };
}

/*
 * A shape needs the underlying posture and fade weight at the same second
 * to move held goals along the joint arc.
 */
interface IAirborneShapeLayer {
  name: IAutoMovieMotionHumanAirborneShape.Shape;
  channels: readonly AutoMovieHumanLimb[];
  blend: AirborneShapeBlend;
  lend: AirborneShapeBlend;
  apply(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    context: IAutoMovieMotionHumanLayer.IContext,
  ): IAutoMovieMotionHumanPosture;
}

/*
 * The limb channels and posture blend for one airborne shape.
 */
interface IAirborneShapeDefinition {
  channels: AutoMovieHumanLimb[];
  blend: AirborneShapeBlend;
}

/*
 * Construct the clinical keys, demanded limb chains and their native blend.
 */
function prepareAirborneShape(
  shape: IAutoMovieMotionHumanAirborneShape.Shape,
): IAirborneShapeDefinition {
  const joints: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = AIRBORNE_SHAPE_ANGLES[shape];
  const legs: boolean =
    joints.leftUpperLeg !== undefined ||
    joints.rightUpperLeg !== undefined ||
    joints.leftLowerLeg !== undefined ||
    joints.rightLowerLeg !== undefined;
  const claimed: readonly AutoMovieHumanLimb[] = legs
    ? ["leftLeg", "rightLeg"]
    : ["leftArm", "rightArm"];
  const requested: AutoMovieHumanoidBone[] = [];
  const demands: Partial<
    Record<AutoMovieHumanLimb, readonly AutoMovieHumanoidBone[]>
  > = {};
  // A limb's chain holds three distinct bones, and the two claimed limbs
  // share none.
  for (const limb of claimed) {
    const chain: AutoMovieHumanoidBone[] = [...AIRBORNE_ARM_CHAIN[limb]];
    demands[limb] = chain;
    requested.push(...chain);
  }
  const omit: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs(claimed);
  const blend: AirborneShapeBlend = (
    posture: IAutoMovieMotionHumanPosture,
    _t: number,
    context: IAutoMovieMotionHumanLayer.IContext,
    weight: number,
    assembly?: IAutoMovieMotionHumanPosture.ReceiveAssembly,
  ): IAutoMovieMotionHumanPosture => {
    if (weight <= 0) return posture;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = omit(posture.limbs);
    const held: AutoMovieHumanLimb[] = [];
    for (const limb of claimed)
      if (posture.limbs[limb] !== undefined) held.push(limb);
    const local: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
      ...joints,
    };
    // Fade in the body's clinical joint coordinates. A held endpoint follows
    // the joint arc below, including when the original foot came from IK.
    if (weight < 1) {
      const base: IAutoMoviePose | undefined =
        held.length === 0
          ? undefined
          : prepareResolveHumanPosture(context.body, requested)(posture)
              .pose;
      for (const limb of claimed) {
        for (const bone of AIRBORNE_ARM_CHAIN[limb]) {
          const to: readonly [number, number, number] | undefined =
            joints[bone];
          if (to === undefined) continue;
          const actual: IAutoMovieJointPose | undefined = base?.joints.find(
            (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
          );
          const authored: readonly [number, number, number] | undefined =
            posture.joints[bone];
          const x: number = actual?.flexion ?? authored?.[0] ?? 0;
          const y: number = actual?.abduction ?? authored?.[1] ?? 0;
          const z: number = actual?.twist ?? authored?.[2] ?? 0;
          local[bone] = [
            x + weight * (to[0] - x),
            y + weight * (to[1] - y),
            z + weight * (to[2] - z),
          ];
        }
      }
    }
    const shaped: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints: local,
      limbs,
    };
    if (held.length === 0) return shaped;
    const observed: readonly AutoMovieHumanoidBone[] =
      held.length === claimed.length ? requested : demands[held[0]!]!;

    // A held goal goes where the shape's joints put the end joint, posed
    // before the whole-body turn the goals are stated under, so a
    // fading layer moves the goal there and never drops it mid-air.
    const { rotation: turned, ...unturned } = shaped;
    const still: IAutoMovieMotionHumanPosture =
      turned === undefined ? shaped : unturned;
    // No limb or digit changes the direct pose here. Its root and joints
    // are also those of the final authored goals added to limbs below.
    const direct: IAutoMovieMotionHumanPosture.IAssembled | undefined =
      assembly !== undefined &&
      still === shaped &&
      still.digits === undefined &&
      limbs.leftArm === undefined &&
      limbs.rightArm === undefined &&
      limbs.leftLeg === undefined &&
      limbs.rightLeg === undefined
        ? prepareAssembleHumanPosture(context.body)(still)
        : undefined;
    const pose: IAutoMoviePose =
      direct?.pose ??
      prepareResolveHumanPosture(context.body, observed)(still).pose;
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      context.body,
      observed,
    )(pose);
    function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
    }
    for (const limb of held) {
      const [upper, middle, end]: readonly [
        AutoMovieHumanoidBone,
        AutoMovieHumanoidBone,
        AutoMovieHumanoidBone,
      ] = AIRBORNE_ARM_CHAIN[limb];
      const top: IAutoMovieVector3 = at(upper);
      const joint: IAutoMovieVector3 = at(middle);
      const point: IAutoMovieVector3 = at(end);
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        top,
      );
      const along: number =
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(joint, top),
          axis,
        ) / AutoMovieEngineVector3.dot(axis, axis);
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        joint,
        AutoMovieEngineVector3.add(
          top,
          AutoMovieEngineVector3.scale(axis, along),
        ),
      );
      const goal: IAutoMovieHumanLimbGoal = posture.limbs[limb]!;
      limbs[limb] = {
        ...goal,
        point,
        bend:
          AutoMovieEngineVector3.length(out) >
          Math.sqrt(Number.EPSILON) * AutoMovieEngineVector3.length(axis)
            ? AutoMovieEngineVector3.add(joint, out)
            : goal.bend,
      };
    }
    if (direct !== undefined) assembly!(direct);
    return shaped;
  };
  return { channels: [...claimed], blend };
}

/*
 * Each limb's upper, middle and end joints' bones.
 */
const AIRBORNE_ARM_CHAIN: Readonly<
  Record<
    AutoMovieHumanLimb,
    readonly [
      AutoMovieHumanoidBone,
      AutoMovieHumanoidBone,
      AutoMovieHumanoidBone,
    ]
  >
> = {
  leftArm: ["leftUpperArm", "leftLowerArm", "leftHand"],
  rightArm: ["rightUpperArm", "rightLowerArm", "rightHand"],
  leftLeg: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  rightLeg: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
};
