import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * The hand while one digit presses: that digit straight, as the flat hand
 * holds it, for its inverse kinematics to take down to the key. Each other
 * digit takes the first shape that clears the key plane by the hover height,
 * in order from relaxed, or lifts its own tip to that height in the shape that
 * clears it most.
 */
export function preparePressShape(
  body: IAutoMovieMotionHumanBody,
  props: IAutoMovieMotionHumanHand.IPressShape,
): (
  press: IAutoMovieMotionHumanHand.IShapedPress,
) => IAutoMovieMotionHumanHand.IPressShaped {
  const { side, hover }: IAutoMovieMotionHumanHand.IPressShape = props;
  const digits: readonly IShapedDigit[] = FINGERS.map(
    (finger: Finger): IShapedDigit => prepareDigit(body, side, finger),
  );
  return (
    press: IAutoMovieMotionHumanHand.IShapedPress,
  ): IAutoMovieMotionHumanHand.IPressShaped => {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(press.wrist.rotation),
      press.normal,
    );
    const clearance: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(press.wrist.point, press.point),
      press.normal,
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    const lifted: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    for (const digit of digits) {
      if (press.digit.startsWith(digit.finger)) {
        Object.assign(joints, digit.straight);
        continue;
      }
      const { form, height }: IClearance = clearest(
        digit.forms,
        up,
        clearance,
        hover,
      );
      Object.assign(joints, form.joints);
      if (height < hover)
        lifted[digit.goal] = {
          on: `${side}Hand`,
          surface: "tip",
          point: AutoMovieEngineVector3.addScaled(form.tip, up, hover - height),
        };
    }
    return { joints, lifted };
  };
}

/* One digit straight and in each shape it may take. */
function prepareDigit(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  finger: Finger,
): IShapedDigit {
  const goal: AutoMovieHumanDigit = `${side}${DIGITS[finger]}`;
  return {
    finger,
    goal,
    straight: bent(side, goal, "flat"),
    forms: SHAPES.map(
      (shape: IAutoMovieMotionHumanHand.Shape): IDigitForm => ({
        joints: bent(side, goal, shape),
        tip: HumanHand.offset(body, side, `${finger}Tip`, shape).point,
      }),
    ),
  };
}

/* One digit's angles in a hand shape. */
function bent(
  side: AutoMovieHumanSide,
  goal: AutoMovieHumanDigit,
  shape: IAutoMovieMotionHumanHand.Shape,
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    Object.entries(HumanHandShape(side, shape)).filter(
      ([bone]: [string, readonly [number, number, number]]): boolean =>
        bone.startsWith(goal),
    ),
  );
}

/* The first form above the hover height, or else the highest. */
function clearest(
  forms: readonly IDigitForm[],
  up: IAutoMovieVector3,
  clearance: number,
  hover: number,
): IClearance {
  const heights: readonly IClearance[] = forms.map(
    (form: IDigitForm): IClearance => ({
      form,
      height: clearance + AutoMovieEngineVector3.dot(form.tip, up),
    }),
  );
  return (
    heights.find((read: IClearance): boolean => read.height >= hover) ??
    heights.reduce(
      (best: IClearance, read: IClearance): IClearance =>
        read.height > best.height ? read : best,
    )
  );
}

/* A digit in one hand shape. */
interface IDigitForm {
  joints: IAutoMovieMotionHumanPosture["joints"];

  /* Its tip in the hand's frame, metres. */
  tip: IAutoMovieVector3;
}

/* A digit, straight and in each shape it may take. */
interface IShapedDigit {
  finger: Finger;
  goal: AutoMovieHumanDigit;
  straight: IAutoMovieMotionHumanPosture["joints"];
  forms: readonly IDigitForm[];
}

/* A form and its tip's height above the key plane, metres. */
interface IClearance {
  form: IDigitForm;
  height: number;
}

type Finger = "thumb" | "index" | "middle" | "ring" | "little";

const FINGERS: readonly Finger[] = [
  "thumb",
  "index",
  "middle",
  "ring",
  "little",
];

const DIGITS: Readonly<
  Record<Finger, "Thumb" | "Index" | "Middle" | "Ring" | "Little">
> = {
  thumb: "Thumb",
  index: "Index",
  middle: "Middle",
  ring: "Ring",
  little: "Little",
};

/* The shapes a digit that does not press takes, in order of preference. */
const SHAPES: readonly IAutoMovieMotionHumanHand.Shape[] = [
  "relaxed",
  "flat",
  "fist",
];
