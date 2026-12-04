import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareWrittenHumanSeeds } from "../../internal/body-kinematics/prepareWrittenHumanSeeds";
import { prepareSeatedFlatHand } from "../../internal/seated-placement/prepareSeatedFlatHand";
import { seatedHandsThighs } from "./seatedHandsThighs";

/*
 * Seated hand placements on the thighs and armrests. A placement invocation
 * owns its resolved bones so its target and hanging origin share one solve.
 * Every current joint and relevant goal is still admitted and fitted.
 */
export namespace seatedHands {
  /*
   * Lay both palms on their own front thighs, fingers toward the knees, each
   * at the slide its action keeps (`seatedHandsThighs.prepareEntered`), the
   * thigh's front region when none. The input's leg goals are solved before the
   * surface is measured.
   * Parameter body: The body.
   * Parameter side: One hand when supplied; both when absent.
   * Parameter skin: The palms and thigh skin prepared once for the law.
   * Returns: From the posture with its leg goals and each palm's slide along
   * its thigh where the action keeps one, the arm goals.
   */
  export function prepareHands(
    body: IAutoMovieMotionHumanBody,
    side?: AutoMovieHumanSide,
    skin?: seatedHandsThighs.PalmRests,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    kept?: seatedHandsThighs.Slides,
  ) => IAutoMovieMotionHumanPosture["limbs"] {
    const sides: readonly AutoMovieHumanSide[] =
      side === undefined ? SIDES : [side];
    const resolve: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieResolvedBones = prepareResolved(
      body,
      thighBones(body, sides, false),
    );
    const thighs: ReturnType<typeof seatedHandsThighs.prepareThighs> =
      seatedHandsThighs.prepareThighs(body, sides, skin);
    return (
      posture: IAutoMovieMotionHumanPosture,
      kept?: seatedHandsThighs.Slides,
    ): IAutoMovieMotionHumanPosture["limbs"] =>
      thighs(posture, resolve(posture), kept);
  }

  /*
   * Move the hands from their posed hanging origins to their thighs by a
   * caller-eased ratio, clamped by the endpoint branches at zero and one.
   * Each palm keeps the given slide along its thigh where one is given
   * (`seatedHandsThighs.prepareEntered`).
   * Parameter body: The body.
   * Parameter skin: The palms and thigh skin prepared once for the law.
   * Returns: From the posture, the ratio and the slides, the posture with arm
   * goals.
   */
  export function prepareArms(
    body: IAutoMovieMotionHumanBody,
    skin?: seatedHandsThighs.PalmRests,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    kept?: seatedHandsThighs.Slides,
  ) => IAutoMovieMotionHumanPosture {
    const toward: ReturnType<typeof prepareTowardThighs> =
      prepareTowardThighs(body, SIDES, skin);
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      kept?: seatedHandsThighs.Slides,
    ): IAutoMovieMotionHumanPosture => toward(posture, ratio, undefined, kept);
  }

  /*
   * Rest each hand on its armrest when supplied, otherwise on its thigh. Inputs
   * contain placed legs and directly authored hanging arms; the ratio is zero
   * hanging to one bearing, and armrest coordinates are world metres. A palm
   * on a thigh keeps the given slide along it where one is given
   * (`seatedHandsThighs.prepareEntered`), and reads the flat palm and the thigh
   * skin prepared once for the caller's law where given (`prepareSeatedPalms`).
   * Parameter body: The body.
   * Parameter rests: The seat's armrests, world metres; none when absent.
   * Parameter yaw: The seat's heading, degrees.
   * Parameter palms: The flat palms and the thigh skin prepared once for the
   * caller's law.
   * Returns: From the posture, the ratio and the slides, the posture with arm
   * goals, or unchanged at 0; a hand on an armrest bears once it is down.
   */
  export function prepareRested(
    body: IAutoMovieMotionHumanBody,
    rests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> | undefined,
    yaw: number,
    palms?: seatedHandsThighs.PalmRests,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    kept?: seatedHandsThighs.Slides,
  ) => IAutoMovieMotionHumanPosture {
    if (
      rests === undefined ||
      (rests.left === undefined && rests.right === undefined)
    ) {
      const arms: ReturnType<typeof prepareArms> = prepareArms(body, palms);
      return (
        posture: IAutoMovieMotionHumanPosture,
        ratio: number,
        kept?: seatedHandsThighs.Slides,
      ): IAutoMovieMotionHumanPosture =>
        ratio <= 0 ? posture : arms(posture, ratio, kept);
    }
    // The hands that rest on a thigh are the ones with no armrest.
    const sides: readonly AutoMovieHumanSide[] = [
      ...(rests.left === undefined ? (["left"] as const) : []),
      ...(rests.right === undefined ? (["right"] as const) : []),
    ];
    const toward: ReturnType<typeof prepareTowardThighs> =
      prepareTowardThighs(body, sides, palms);
    const goals: ReturnType<typeof prepareRestGoals> = prepareRestGoals(
      body,
      rests,
      yaw,
    );
    // The bones the thighs need, and the hands an armrest takes.
    const withRests: (wrists: boolean) => AutoMovieHumanoidBone[] = (
      wrists: boolean,
    ): AutoMovieHumanoidBone[] => [
      ...thighBones(body, sides, wrists),
      ...(rests.left === undefined ? [] : (["leftHand"] as const)),
      ...(rests.right === undefined ? [] : (["rightHand"] as const)),
    ];
    const dry: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
      prepareResolved(body, withRests(false));
    const wet: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
      prepareResolved(body, withRests(true));
    // The hanging origins are read with the leg goals alone.
    const hanging: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieResolvedBones = prepareResolved(body, undefined);
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      kept?: seatedHandsThighs.Slides,
    ): IAutoMovieMotionHumanPosture => {
      if (ratio <= 0) return posture;
      if (
        posture.limbs.leftArm === undefined &&
        posture.limbs.rightArm === undefined
      ) {
        const bones: IAutoMovieResolvedBones = (ratio < 1 ? wet : dry)(posture);
        return goals(toward(posture, ratio, bones, kept), ratio, bones);
      }
      const placed: IAutoMovieMotionHumanPosture = toward(
        posture,
        ratio,
        undefined,
        kept,
      );
      return goals(
        placed,
        ratio,
        hanging({ ...placed, limbs: legsOnly(placed) }),
      );
    };
  }

  /*
   * The bearing wrist that puts the body's flat palm on an armrest, palm down
   * and fingers along the seat's yaw, in world metres and degrees.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter rest: The armrest's point, world metres.
   * Parameter yaw: The seat's heading, degrees.
   * Returns: From the posture with its legs placed, the arm's goal.
   */
  export function prepareArmrest(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    rest: IAutoMovieVector3,
    yaw: number,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
    const rotation: IAutoMovieQuaternion = HumanHand.prepareRotation(side)({
      fingers: prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw,
      })({ x: 0, y: 0, z: 1 }),
      palm: { x: 0, y: -1, z: 0 },
    });
    // The stated rest is beneath the wrist. The palm plane extends from
    // its centre back under the carpus to the bearing heel of the hand.
    const palm: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      HumanHand.prepareOffset(body, side, "palm", "flat")().point,
    );
    const underside: IAutoMovieVector3 = { x: 0, y: Math.min(0, palm.y), z: 0 };
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      rest,
      underside,
    );
    const contact: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(rotation),
      underside,
    );
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(body, side, 0.2);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieHumanLimbGoal => ({
      point,
      contact,
      rotation,
      bend: hang(posture),
      planted: true,
    });
  }

  /*
   * Preserve the public spread-then-leg-read order and its original
   * present-goal observations.
   */
  function legsOnly(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture["limbs"] {
    return {
      ...(posture.limbs.leftLeg === undefined
        ? {}
        : { leftLeg: posture.limbs.leftLeg }),
      ...(posture.limbs.rightLeg === undefined
        ? {}
        : { rightLeg: posture.limbs.rightLeg }),
    };
  }

  /*
   * Write armrest goals from the exact hanging-origin map owned by the call.
   * Parameter body: The body.
   * Parameter rests: The armrests, world metres; at least one given.
   * Parameter yaw: The seat's heading, degrees.
   * Returns: From the posture, the ratio and the resolved bones, the posture
   * with the armrest goals of the hands that have one.
   */
  function prepareRestGoals(
    body: IAutoMovieMotionHumanBody,
    rests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    yaw: number,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanPosture {
    const armrests: IArmrest[] = [
      ...(rests.left === undefined
        ? []
        : [
            {
              side: "left" as const,
              hand: AutoMovieEngineBoneIndex.leftHand,
              goal: prepareArmrest(body, "left", rests.left, yaw),
            },
          ]),
      ...(rests.right === undefined
        ? []
        : [
            {
              side: "right" as const,
              hand: AutoMovieEngineBoneIndex.rightHand,
              goal: prepareArmrest(body, "right", rests.right, yaw),
            },
          ]),
    ];
    const flatten: ReturnType<typeof prepareFlattened> = prepareFlattened(
      body,
      armrests.map(({ side }: IArmrest): AutoMovieHumanSide => side),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      bones: IAutoMovieResolvedBones,
    ): IAutoMovieMotionHumanPosture => {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      const s: number = Math.min(1, ratio);
      for (const { side, hand, goal: armrest } of armrests) {
        const at: IAutoMovieHumanLimbGoal = armrest(posture);
        const wrist: IAutoMovieResolvedBone = bones[hand]!;
        const placed: IAutoMovieHumanLimbGoal =
          s >= 1
            ? at
            : {
                point: AutoMovieEngineVector3.prepareLerp(
                  wrist.worldPosition,
                  at.point,
                )(s),
                rotation: AutoMovieEngineQuaternion.prepareSlerp(
                  wrist.worldRotation,
                  at.rotation!,
                )(s),
                bend: at.bend,
              };
        if (side === "left") limbs.leftArm = placed;
        else limbs.rightArm = placed;
      }
      return flatten({ ...posture, limbs }, s);
    };
  }

  /*
   * Share the input's resolved wrist frames and thigh surfaces in the call.
   * Parameter body: The body.
   * Parameter sides: The hands that rest on a thigh.
   * Parameter skin: The palms and thigh skin prepared once for the law.
   * Returns: From the posture, the ratio, the resolved bones when the caller
   * has them, and the slides, the posture with the hands moved toward the
   * thighs.
   */
  function prepareTowardThighs(
    body: IAutoMovieMotionHumanBody,
    sides: readonly AutoMovieHumanSide[],
    skin?: seatedHandsThighs.PalmRests,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    prepared?: IAutoMovieResolvedBones,
    kept?: seatedHandsThighs.Slides,
  ) => IAutoMovieMotionHumanPosture {
    const thighs: ReturnType<typeof seatedHandsThighs.prepareThighs> =
      seatedHandsThighs.prepareThighs(body, sides, skin);
    const dry: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
      prepareResolved(body, thighBones(body, sides, false));
    const wet: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
      prepareResolved(body, thighBones(body, sides, true));
    const arms: IToward[] = sides.map(
      (side: AutoMovieHumanSide): IToward => ({
        side,
        hand:
          side === "left"
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand,
        clear: seatedHandsThighs.prepareClearThigh(body, side),
      }),
    );
    const flatten: ReturnType<typeof prepareFlattened> = prepareFlattened(
      body,
      sides,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      prepared?: IAutoMovieResolvedBones,
      kept?: seatedHandsThighs.Slides,
    ): IAutoMovieMotionHumanPosture => {
      if (ratio <= 0 || sides.length === 0) return posture;
      const bones: IAutoMovieResolvedBones =
        prepared ?? (ratio < 1 ? wet : dry)(posture);
      const goals: IAutoMovieMotionHumanPosture["limbs"] = thighs(
        posture,
        bones,
        kept,
      );
      if (ratio >= 1)
        return flatten(
          { ...posture, limbs: { ...posture.limbs, ...goals } },
          1,
        );
      const shaped: IAutoMovieMotionHumanPosture = flatten(posture, ratio);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      for (const { side, hand, clear } of arms) {
        const goal: IAutoMovieHumanLimbGoal = (
          side === "left" ? goals.leftArm : goals.rightArm
        )!;
        const wrist: IAutoMovieResolvedBone = bones[hand]!;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
          wrist.worldPosition,
          goal.point,
        )(ratio);
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(
            wrist.worldRotation,
            goal.rotation!,
          )(ratio);
        const placed: IAutoMovieHumanLimbGoal = {
          point: clear(shaped, bones, point, rotation),
          rotation,
          bend: goal.bend,
        };
        if (side === "left") limbs.leftArm = placed;
        else limbs.rightArm = placed;
      }
      return { ...shaped, limbs };
    };
  }

  /*
   * Actuate the fingers of each placed hand along with its wrist: the flat hand
   * with its thumb's metacarpal twisted until the thumb clears the palmar plane
   * (`prepareSeatedFlatHand`), so a palm laid on a thigh or an armrest does not
   * drive its thumb into it.
   */
  function prepareFlattened(
    body: IAutoMovieMotionHumanBody,
    sides: readonly AutoMovieHumanSide[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture {
    const flats: ReturnType<typeof prepareSeatedFlatHand>[] = sides.map(
      (side: AutoMovieHumanSide): ReturnType<typeof prepareSeatedFlatHand> =>
        prepareSeatedFlatHand(body, side),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture => {
      let out: IAutoMovieMotionHumanPosture = posture;
      for (const flat of flats) out = flat(out, ratio);
      return out;
    };
  }

  /*
   * Resolve the call's observed frames under the canonical demand guards, each
   * goal limb placed at the swivel its written joints give it
   * (`writtenHumanSeeds`), never swept cold at every read.
   */
  function prepareResolved(
    body: IAutoMovieMotionHumanBody,
    requested: readonly AutoMovieHumanoidBone[] | undefined,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
    const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body, requested);
    const seeds: ReturnType<typeof prepareWrittenHumanSeeds> =
      prepareWrittenHumanSeeds(body);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
      read(resolve(posture, { near: seeds(posture) }).pose);
  }

  /*
   * Surface bones and knees determine targets; hanging origins also need
   * wrists. A bone named twice is posed once by the demand's ancestor closure.
   */
  function thighBones(
    body: IAutoMovieMotionHumanBody,
    sides: readonly AutoMovieHumanSide[],
    wrists: boolean,
  ): readonly AutoMovieHumanoidBone[] {
    return sides.flatMap(
      (side: AutoMovieHumanSide): readonly AutoMovieHumanoidBone[] =>
        side === "left"
          ? [
              body.surfaces.regions.thighFrontLeft.bone,
              "leftLowerLeg",
              "leftUpperArm",
              ...(wrists ? (["leftHand"] as const) : []),
            ]
          : [
              body.surfaces.regions.thighFrontRight.bone,
              "rightLowerLeg",
              "rightUpperArm",
              ...(wrists ? (["rightHand"] as const) : []),
            ],
    );
  }

  /*
   * The body's fixed bilateral ordering, shared by every placement.
   */
  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
}

/*
 * One hand resting on an armrest: its side, its hand's bone and its goal at a
 * posture.
 */
interface IArmrest {
  side: AutoMovieHumanSide;
  hand: number;
  goal: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal;
}

/*
 * One hand moved toward its thigh: its side, its hand's bone and the clearance
 * of its thigh.
 */
interface IToward {
  side: AutoMovieHumanSide;
  hand: number;
  clear: ReturnType<typeof seatedHandsThighs.prepareClearThigh>;
}
