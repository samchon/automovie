import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * Where the wrist stands for a fingertip's press, the hand's rotation kept.
 *
 * A straight digit of length r from its first joint, swung down by the hover
 * height and the key's travel d, reaches sqrt(r^2 - d^2) ahead of that joint,
 * not r: a tip placed straight over the key would stop short of it by the
 * difference. The knuckle therefore advances along the digit by what the
 * chord loses. An oblique digit also drops along its own axis by d times its
 * slope to the site's normal.
 */
export function preparePressWrist(
  body: IAutoMovieMotionHumanBody,
  props: IAutoMovieMotionHumanHand.IPressWrist,
): (press: IAutoMovieMotionHumanHand.ISitePress) => IAutoMovieVector3 {
  const { side, rotation, hover }: IAutoMovieMotionHumanHand.IPressWrist =
    props;
  const digits: ReadonlyMap<
    IAutoMovieMotionHumanHand.DigitSurface,
    IStraightDigit
  > = prepareDigits(body, side, rotation);
  return (press: IAutoMovieMotionHumanHand.ISitePress): IAutoMovieVector3 => {
    const digit: IStraightDigit | undefined = digits.get(press.digit);
    if (digit === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "digit",
        value: press.digit,
        feasible: { kind: "alternatives", values: [...digits.keys()] },
        reason: `the ${side} hand has no ${press.digit} to press with`,
        fix: "press with a digit the hand has",
      });
    const drop: number = hover + press.travel;
    const slope: number = AutoMovieEngineVector3.dot(digit.along, press.normal);
    const tangentSquared: number = drop * drop * Math.max(0, 1 - slope * slope);
    const advance: number =
      digit.length -
      drop * slope -
      Math.sqrt(Math.max(0, digit.length * digit.length - tangentSquared));
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.addScaled(press.point, press.normal, hover),
        digit.along,
        advance,
      ),
      digit.surface,
    );
  };
}

/* Each digit surface the rig can reach with, straight in the kept rotation. */
function prepareDigits(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
): ReadonlyMap<IAutoMovieMotionHumanHand.DigitSurface, IStraightDigit> {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const wrist: IAutoMovieVector3 | undefined = body.rest.get(hand);
  if (wrist === undefined || !body.topology.reachableBones.has(hand))
    return new Map();
  return new Map(
    FIRST_JOINTS.flatMap(
      ([surface, first]: ISurfaceJoint): [
        IAutoMovieMotionHumanHand.DigitSurface,
        IStraightDigit,
      ][] => {
        const joint: AutoMovieHumanoidBone = `${side}${first}`;
        const knuckle: IAutoMovieVector3 | undefined = body.rest.get(joint);
        if (knuckle === undefined || !body.topology.reachableBones.has(joint))
          return [];
        const offset: IAutoMovieVector3 = HumanHand.offset(
          body,
          side,
          surface,
          "flat",
        ).point;
        const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          offset,
          AutoMovieEngineVector3.subtract(knuckle, wrist),
        );
        return [
          [
            surface,
            {
              length: AutoMovieEngineVector3.length(span),
              along: AutoMovieEngineVector3.normalize(
                AutoMovieEngineQuaternion.rotateVector(rotation, span),
              ),
              surface: AutoMovieEngineQuaternion.rotateVector(rotation, offset),
            },
          ],
        ];
      },
    ),
  );
}

/* A straight digit in the hand's kept world rotation. */
interface IStraightDigit {
  /* From its first joint to its surface, metres. */
  length: number;

  /* Its unit direction. */
  along: IAutoMovieVector3;

  /* From the wrist to its surface, metres. */
  surface: IAutoMovieVector3;
}

/* A digit surface and the joint its straight span starts at. */
type ISurfaceJoint = readonly [
  IAutoMovieMotionHumanHand.DigitSurface,
  FirstJoint,
];

/* The first joint of each digit. */
type FirstJoint =
  | "ThumbMetacarpal"
  | "IndexProximal"
  | "MiddleProximal"
  | "RingProximal"
  | "LittleProximal";

const FIRST_JOINTS: readonly ISurfaceJoint[] = [
  ["thumbTip", "ThumbMetacarpal"],
  ["thumbPad", "ThumbMetacarpal"],
  ["indexTip", "IndexProximal"],
  ["indexPad", "IndexProximal"],
  ["middleTip", "MiddleProximal"],
  ["middlePad", "MiddleProximal"],
  ["ringTip", "RingProximal"],
  ["ringPad", "RingProximal"],
  ["littleTip", "LittleProximal"],
  ["littlePad", "LittleProximal"],
];
