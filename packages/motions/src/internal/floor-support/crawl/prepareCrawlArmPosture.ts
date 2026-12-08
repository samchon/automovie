import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import {
  prepareBlendHumanJointBetween,
} from "../../joint-interpolation/prepareBlendHumanJointBetween";
import {
  prepareHumanShapeBlend,
} from "../../pose-shape-blend/prepareHumanShapeBlend";
import { FLAT } from "./FLAT";
import type { IArmJoint } from "./prepare-crawl-arm-posture/IArmJoint";
import type { IDigit } from "./prepare-crawl-arm-posture/IDigit";
import type { IDigits } from "./prepare-crawl-arm-posture/IDigits";
import { writeArms } from "./prepare-crawl-arm-posture/writeArms";

/**
 * Prepare a posture with both arms written by their joints, carried in joint
 * space from held angles toward others by a ratio, each hand shaped flat with
 * them (`HumanHand.shape`), and the arms' goals removed. Body/angles remain
 * unchanged while the current trunk, finger fallbacks and ratio vary.
 * Parameter body: The body.
 * Parameter held: Each arm's angles at ratio 0.
 * Parameter toward: Each arm's angles at ratio 1.
 * Returns: A reader of the posture from a posture and a ratio in [0, 1].
 */
export function prepareCrawlArmPosture(
  body: IAutoMovieMotionHumanBody,
  held: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>,
  toward: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  // Each arm's three joints with their fixed-endpoint readers, in the order
  // they are written.
  function arm(side: AutoMovieHumanSide): IArmJoint[] {
    return [
      {
        bone: `${side}UpperArm`,
        read: prepareBlendHumanJointBetween(
          body,
          `${side}UpperArm`,
        )(held[side].upper, toward[side].upper),
      },
      {
        bone: `${side}LowerArm`,
        read: prepareBlendHumanJointBetween(
          body,
          `${side}LowerArm`,
        )(held[side].lower, toward[side].lower),
      },
      {
        bone: `${side}Hand`,
        read: prepareBlendHumanJointBetween(
          body,
          `${side}Hand`,
        )(held[side].hand, toward[side].hand),
      },
    ];
  }
  const arms: Record<AutoMovieHumanSide, IArmJoint[]> = {
    left: arm("left"),
    right: arm("right"),
  };
  // Each hand's digits in the flat shape's order, with the held angles'
  // finger each takes at ratio 0, and, when every digit has one, the blend
  // to the flat shape, the same at every moment.
  function digitsOf(side: AutoMovieHumanSide): IDigits {
    const list: IDigit[] = (
      Object.keys(FLAT[side]) as AutoMovieHumanoidBone[]
    ).map(
      (bone: AutoMovieHumanoidBone): IDigit => ({
        bone,
        fixed: held[side].fingers?.[bone],
        to: FLAT[side][bone]!,
      }),
    );
    const fixed: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const digit of list)
      if (digit.fixed !== undefined) fixed[digit.bone] = digit.fixed;
    return {
      list,
      blend: list.every((digit: IDigit): boolean => digit.fixed !== undefined)
        ? prepareHumanShapeBlend(fixed, FLAT[side])
        : undefined,
    };
  }
  const digits: Record<AutoMovieHumanSide, IDigits> = {
    left: digitsOf("left"),
    right: digitsOf("right"),
  };
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture =>
    writeArms(posture, ratio, arms, digits);
}
