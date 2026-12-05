import { FLAT } from "./FLAT";
import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanoidBone,
} from "@automovie/interface";
import {
  prepareBlendHumanJointBetween,
} from "../../joint-interpolation/prepareBlendHumanJointBetween";
import {
  prepareHumanShapeBlend,
} from "../../pose-shape-blend/prepareHumanShapeBlend";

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

/**
 * Fixed clinical pairs use their numerical owner; changing pairs share one
 * synchronous metadata pass.
 */
function writeArms(
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  arms: Record<AutoMovieHumanSide, IArmJoint[]>,
  digits: Record<AutoMovieHumanSide, IDigits>,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };
  // Both arms' goals are removed: the joints carry them.
  const { leftArm: _leftArm, rightArm: _rightArm, ...limbs } = posture.limbs;
  for (const side of ["left", "right"] as const) {
    for (const joint of arms[side]) joints[joint.bone] = joint.read(ratio);
    if (digits[side].blend !== undefined)
      Object.assign(joints, digits[side].blend(ratio));
    else {
      // A digit the held angles leave out starts from the posture's own.
      const shown: IAutoMovieMotionHumanPosture["joints"] = {};
      const missing: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const digit of digits[side].list) {
        const start: readonly [number, number, number] | undefined =
          digit.fixed ?? posture.joints[digit.bone];
        const from: readonly [number, number, number] = start ?? [0, 0, 0];
        const out = start === undefined ? missing : shown;
        out[digit.bone] = [
          from[0] + (digit.to[0] - from[0]) * ratio,
          from[1] + (digit.to[1] - from[1]) * ratio,
          from[2] + (digit.to[2] - from[2]) * ratio,
        ];
      }
      Object.assign(joints, shown, missing);
    }
  }
  return { ...posture, joints, limbs };
}

/**
 * A digit of the flat hand and the finger the held angles give it, if any.
 */
interface IDigit {
  bone: AutoMovieHumanoidBone;
  fixed: readonly [number, number, number] | undefined;
  to: readonly [number, number, number];
}

/**
 * A hand's digits in the deterministic order of the flat shape, and the blend
 * to it where every digit is fixed.
 */
interface IDigits {
  list: IDigit[];
  blend: ((ratio: number) => IAutoMovieMotionHumanPosture["joints"]) | undefined;
}

/**
 * An arm joint and its fixed-endpoint reader, one of six owned by one
 * descent plan.
 */
interface IArmJoint {
  bone: AutoMovieHumanoidBone;
  read: ReturnType<ReturnType<typeof prepareBlendHumanJointBetween>>;
}
