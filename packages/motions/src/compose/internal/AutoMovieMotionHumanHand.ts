import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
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
 * A hand shaped by a weight.
 * Parameter props: The hand, the shape, the window and the weight.
 * Returns: The primitive, on the hand's channel.
 */
export function humanHandShape(
  props: IAutoMovieMotionHumanHand.IShape,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: [`${props.side}Hand`],
    reads: [`${props.side}Hand`],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      const weight: number = Math.min(1, Math.max(0, props.weight(seconds)));
      return {
        ...posture,
        joints: {
          ...posture.joints,
          ...humanHandFingers(
            props.side,
            props.shape,
            props.curl ?? 0,
            weight,
            posture.joints,
          ),
        },
      };
    },
  };
}

/*
 * A hand formed into a shape and released: the weight rises over one window
 * and falls over another on the clock's envelope, and the hand is written
 * from the first instant to the last.
 * Parameter clock: The action's clock.
 * Parameter side: The hand.
 * Parameter rise: The instants the shape starts forming and is formed at.
 * Parameter fall: The instants the shape starts releasing and is released at.
 * Parameter asked: The shape.
 * Parameter curl: Extra flexion of the fingers over the shape, degrees; 0 by
 * default.
 * Returns: The primitive.
 */
export function humanHandForm(
  clock: IAutoMovieMotionClock,
  side: AutoMovieHumanSide,
  rise: readonly [string, string],
  fall: readonly [string, string],
  asked: IAutoMovieMotionHumanHand.Shape,
  curl: number = 0,
): IAutoMovieMotionHumanPrimitive {
  return humanHandShape({
    side,
    shape: asked,
    curl,
    from: clock.at(rise[0]),
    to: clock.at(fall[1]),
    weight: (seconds: number): number => clock.envelope(rise, fall, seconds),
  });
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
