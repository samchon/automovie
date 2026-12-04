import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { prepareBlendHumanJointBetween } from "../../internal/joint-interpolation/prepareBlendHumanJointBetween";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * An action's arms handed between two sets of joints by an IK weight (ozz-
 * animation `IKTwoBoneJob::weight`, which lerps the IK correction toward
 * identity, `src/animation/runtime/ik_two_bone_job.cc`; Godot's modifier
 * `influence`, `scene/3d/skeleton_3d.cpp`): a hand entered off where the
 * action's trajectory lays it settles onto the trajectory over the action's first
 * stretch, and an arm leaving a trajectory is eased onto the arm that follows,
 * instead of snapping between the two in a cut.
 */
export namespace easeHumanArms {
  /*
   * A posture with its arms' and digits' joints eased from one set to
   * another by a weight, the arm links on their own joints' arcs
   * (`blendHumanJoint`) and the digits angle by angle, as a trajectory plays
   * them.
   * Parameter body: The body.
   * Parameter eases: Whether a joint is eased.
   * Parameter from: A joint's angles at weight 0; the posture's own where
   * none is given.
   * Parameter to: A joint's angles at weight 1; the posture's own where none
   * is given.
   * Returns: For the posture whose joints are eased and the weight, 0 for
   * `from` and 1 for `to`, the posture with those joints eased.
   */
  export function prepareEased(
    body: IAutoMovieMotionHumanBody,
    eases: (bone: AutoMovieHumanoidBone) => boolean,
    from: (
      bone: AutoMovieHumanoidBone,
    ) => readonly [number, number, number] | undefined,
    to: (
      bone: AutoMovieHumanoidBone,
    ) => readonly [number, number, number] | undefined,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ) => IAutoMovieMotionHumanPosture {
    // Each linked bone's blend, by its place in the pose.
    const blends: ReturnType<typeof prepareBlendHumanJointBetween>[] = [];
    for (const bone of Object.keys(LINKED) as AutoMovieHumanoidBone[])
      blends[AutoMovieEngineBoneIndex[bone]] = prepareBlendHumanJointBetween(
        body,
        bone,
      );
    return (
      posture: IAutoMovieMotionHumanPosture,
      weight: number,
    ): IAutoMovieMotionHumanPosture => {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      for (const bone of Object.keys(
        posture.joints,
      ) as AutoMovieHumanoidBone[]) {
        const own: readonly [number, number, number] | undefined =
          posture.joints[bone];
        if (own === undefined || ARM_SIDE[bone] === undefined || !eases(bone))
          continue;
        const a: readonly [number, number, number] = from(bone) ?? own;
        const b: readonly [number, number, number] = to(bone) ?? own;
        joints[bone] = LINKED[bone] !== undefined
          ? blends[AutoMovieEngineBoneIndex[bone]]!(a, b)(weight)
          : [
              a[0] + (b[0] - a[0]) * weight,
              a[1] + (b[1] - a[1]) * weight,
              a[2] + (b[2] - a[2]) * weight,
            ];
      }
      return { ...posture, joints };
    };
  }

  /*
   * The hands an action is entered with off where its trajectory lays them at
   * its start: each wrist farther than the skin the tangle audit allows
   * (`AutoMovieEngineFilmTolerance.SELF`) from the trajectory's, with that
   * side's arm and digit joints as entered, to settle from.
   * Parameter body: The body.
   * Returns: For the action's posture at its start, its arms written, and the
   * pose the action is entered with, as displayed, the settling sides and
   * their entered joints.
   */
  export function prepareSettling(
    body: IAutoMovieMotionHumanBody,
  ): (laid: IAutoMovieMotionHumanPosture, shown: IAutoMoviePose) => ISettling {
    const hands: readonly AutoMovieHumanoidBone[] = ["leftHand", "rightHand"];
    // Each hand with its wrist's index and its three arm bones, once.
    const arms: {
      side: AutoMovieHumanSide;
      handAt: number;
      upper: `${AutoMovieHumanSide}UpperArm`;
      lower: `${AutoMovieHumanSide}LowerArm`;
      hand: `${AutoMovieHumanSide}Hand`;
    }[] = [
      {
        side: "left",
        handAt: AutoMovieEngineBoneIndex.leftHand,
        upper: "leftUpperArm",
        lower: "leftLowerArm",
        hand: "leftHand",
      },
      {
        side: "right",
        handAt: AutoMovieEngineBoneIndex.rightHand,
        upper: "rightUpperArm",
        lower: "rightLowerArm",
        hand: "rightHand",
      },
    ];
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      hands,
    );
    const angles: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanArmAnglesAngles>
    > = {
      left: prepareHumanArmAnglesAngles("left"),
      right: prepareHumanArmAnglesAngles("right"),
    };
    return (
      laid: IAutoMovieMotionHumanPosture,
      shown: IAutoMoviePose,
    ): ISettling => {
      const trajectory: IAutoMovieResolvedBones = posed(resolve(laid).pose);
      const entry: IAutoMovieResolvedBones = posed(shown);
      const sides: Partial<Record<AutoMovieHumanSide, true>> = {};
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const { side, handAt, upper, lower, hand } of arms) {
        if (
          AutoMovieEngineVector3.distance(
            trajectory[handAt]!.worldPosition,
            entry[handAt]!.worldPosition,
          ) <= AutoMovieEngineFilmTolerance.SELF
        )
          continue;
        sides[side] = true;
        const arm: IAutoMovieMotionHumanArmAngles.IAngles =
          angles[side](shown);
        joints[upper] = arm.upper;
        joints[lower] = arm.lower;
        joints[hand] = arm.hand;
        for (const [bone, angles] of Object.entries(arm.fingers ?? {}))
          if (angles !== undefined)
            joints[bone as AutoMovieHumanoidBone] = angles;
      }
      return { sides, joints };
    };
  }

  /*
   * The hands that settle and the joints they settle from.
   */
  export interface ISettling {
    /*
     * The sides entered off their trajectory.
     */
    sides: Partial<Record<AutoMovieHumanSide, true>>;

    /*
     * Their arm and digit joints as entered.
     */
    joints: IAutoMovieMotionHumanPosture["joints"];
  }

  /*
   * Whether a bone is on a settling side.
   * Parameter settling: The settling hands.
   * Returns: The test.
   */
  export function on(
    settling: ISettling,
  ): (bone: AutoMovieHumanoidBone) => boolean {
    return (bone: AutoMovieHumanoidBone): boolean => {
      const side: AutoMovieHumanSide | undefined = ARM_SIDE[bone];
      return side !== undefined && settling.sides[side] === true;
    };
  }
}

/*
 * The side of the arm a bone is of: the upper arm, the forearm, the hand and
 * the fifteen bones of the digits; none for a bone of no arm.
 */
const ARM_SIDE: Readonly<Partial<Record<AutoMovieHumanoidBone, AutoMovieHumanSide>>> =
  {
    leftUpperArm: "left",
    leftLowerArm: "left",
    leftHand: "left",
    leftThumbMetacarpal: "left",
    leftThumbProximal: "left",
    leftThumbDistal: "left",
    leftIndexProximal: "left",
    leftIndexIntermediate: "left",
    leftIndexDistal: "left",
    leftMiddleProximal: "left",
    leftMiddleIntermediate: "left",
    leftMiddleDistal: "left",
    leftRingProximal: "left",
    leftRingIntermediate: "left",
    leftRingDistal: "left",
    leftLittleProximal: "left",
    leftLittleIntermediate: "left",
    leftLittleDistal: "left",
    rightUpperArm: "right",
    rightLowerArm: "right",
    rightHand: "right",
    rightThumbMetacarpal: "right",
    rightThumbProximal: "right",
    rightThumbDistal: "right",
    rightIndexProximal: "right",
    rightIndexIntermediate: "right",
    rightIndexDistal: "right",
    rightMiddleProximal: "right",
    rightMiddleIntermediate: "right",
    rightMiddleDistal: "right",
    rightRingProximal: "right",
    rightRingIntermediate: "right",
    rightRingDistal: "right",
    rightLittleProximal: "right",
    rightLittleIntermediate: "right",
    rightLittleDistal: "right",
  };

/*
 * The arm links, eased on their own joints' arcs (`blendHumanJoint`); the
 * digits are eased angle by angle, as a trajectory plays them.
 */
const LINKED: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  leftUpperArm: true,
  leftLowerArm: true,
  leftHand: true,
  rightUpperArm: true,
  rightLowerArm: true,
  rightHand: true,
};
