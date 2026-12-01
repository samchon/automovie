import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * A hand's finger and thumb angles on their way from the flexion a posture
 * holds for them (a palm the entry laid flat on a thigh, a grip an earlier
 * action closed), or from the relaxed cascade where it holds none, to a shape.
 * Parameter side: The hand.
 * Parameter shape: The shape at weight 1.
 * Parameter curl: Extra flexion of the fingers over the shape, degrees.
 * Parameter weight: How far to the shape, in [0, 1].
 * Parameter held: The joints the hand is shaped over.
 * Returns: Angles for every finger and thumb segment of that hand.
 */
export function humanHandFingers(
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
  curl: number,
  weight: number,
  held: IAutoMovieMotionHumanPosture["joints"] = {},
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    entries(side, shape).map(
      (finger: IFinger): [string, [number, number, number]] => [
        finger.bone,
        interpolated(
          finger.asked,
          held[finger.bone]?.[0] ?? finger.relaxed,
          finger.curls,
          curl,
          weight,
        ),
      ],
    ),
  );
}

/*
 * Fixed scalar values of one named finger segment, in original shape order.
 */
interface IFinger {
  bone: AutoMovieHumanoidBone;
  asked: number;
  relaxed: number;
  curls: boolean;
}

/*
 * Compile only unchanged named-shape scalars; every output remains independent.
 */
function entries(
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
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
      asked: asked[bone]![0],
      relaxed: relaxed[bone]![0],
      curls: !bone.includes("Thumb"),
    }),
  );
}

/*
 * Preserve the original curl addition, subtraction and multiplication grouping.
 */
function interpolated(
  asked: number,
  relaxed: number,
  curls: boolean,
  curl: number,
  weight: number,
): [number, number, number] {
  const a: number = asked + (curls ? curl : 0);
  const r: number = relaxed;
  return [r + (a - r) * weight, 0, 0];
}
