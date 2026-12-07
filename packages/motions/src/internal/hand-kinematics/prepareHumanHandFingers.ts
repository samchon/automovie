import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HumanHandShape } from "./presets/HumanHandShape";

/**
 * A hand's finger and thumb angles on their way from the flexion a posture
 * holds for them (a palm the entry laid flat on a thigh, a grip an earlier
 * action closed), or from the relaxed cascade where it holds none, to a shape.
 * Parameter side: The hand.
 * Parameter shape: The shape at weight 1.
 * Parameter curl: Extra flexion of the fingers over the shape, degrees.
 * Returns: The reader of the angles for every finger and thumb segment of that
 * hand, from how far to the shape, in [0, 1], and the joints the hand is shaped
 * over.
 */
export function prepareHumanHandFingers(
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
  curl: number,
): (
  weight: number,
  held?: IAutoMovieMotionHumanPosture["joints"],
  into?: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture["joints"] {
  const fingers: readonly IFinger[] = entries(side, shape, curl);
  const count: number = fingers.length;
  return (
    weight: number,
    held: IAutoMovieMotionHumanPosture["joints"] = {},
    into?: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = into ?? {};
    for (let i: number = 0; i < count; ++i) {
      const { bone, asked, relaxed }: IFinger = fingers[i]!;
      const existing: readonly [number, number, number] | undefined =
        held[bone];
      const from: number = existing !== undefined ? existing[0] : relaxed;
      joints[bone] = [from + (asked - from) * weight, 0, 0];
    }
    return joints;
  };
}

/**
 * Fixed scalar values of one named finger segment, in original shape order; the
 * asked flexion has the curl of a finger added.
 */
interface IFinger {
  bone: AutoMovieHumanoidBone;
  asked: number;
  relaxed: number;
}

/**
 * Compile only unchanged named-shape scalars; every output remains independent.
 */
function entries(
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
  curl: number,
): readonly IFinger[] {
  const asked: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    shape,
  );
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "relaxed",
  );
  return (Object.keys(asked) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IFinger => ({
      bone,
      asked: asked[bone]![0] + (bone.includes("Thumb") ? 0 : curl),
      relaxed: relaxed[bone]![0],
    }),
  );
}
