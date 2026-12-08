import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import type { IFields } from "./IFields";
import type { IFoot } from "./IFoot";
import type { IReaders } from "./IReaders";

/**
 * Prepare one foot's two readings.
 */
export function prepareReaders(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
): IReaders {
  const left: boolean = side === "left";
  const foot: AutoMovieHumanoidBone = left ? "leftFoot" : "rightFoot";
  const knee: AutoMovieHumanoidBone = left ? "leftLowerLeg" : "rightLowerLeg";
  const toe: AutoMovieHumanoidBone = left ? "leftToes" : "rightToes";
  const footAt: number = left
    ? AutoMovieEngineBoneIndex.leftFoot
    : AutoMovieEngineBoneIndex.rightFoot;
  const kneeAt: number = left
    ? AutoMovieEngineBoneIndex.leftLowerLeg
    : AutoMovieEngineBoneIndex.rightLowerLeg;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, [foot]);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    foot,
    knee,
  ]);
  const fields: (posture: IAutoMovieMotionHumanPosture) => IFields = left
    ? ({ limbs, joints }) => ({ goal: limbs.leftLeg!, toes: joints.leftToes! })
    : ({ limbs, joints }) => ({
        goal: limbs.rightLeg!,
        toes: joints.rightToes!,
      });
  return {
    planted: (t: number): IFoot => {
      const { pose }: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolve(posture(t));
      const bones: IAutoMovieResolvedBones = bonesOf(pose);
      return {
        ankle: bones[footAt]!.worldPosition,
        knee: bones[kneeAt]!.worldPosition,
        rotation: bones[footAt]!.worldRotation,
        // Limb fitting can move joint records out of skeleton order.
        toes: pose.joints.find(({ bone }) => bone === toe)?.flexion ?? 0,
      };
    },
    flying: (t: number): IFoot => {
      const raw: IAutoMovieMotionHumanPosture = posture(t);
      const { goal, toes }: IFields = fields(raw);
      return {
        ankle: goal.point,
        knee: goal.bend,
        rotation: goal.rotation!,
        toes: toes[0],
      };
    },
  };
}
