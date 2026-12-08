import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/**
 * The finger joints of a hand shape, clinical degrees.
 * Parameter side: The hand.
 * Parameter form: The shape.
 * Returns: Angles for every finger and thumb segment of that hand.
 */
export function HumanHandShape(
  side: AutoMovieHumanSide,
  form: IAutoMovieMotionHumanHand.Shape,
): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  // The position of rest on a finger whose zero is straight: the body's rest
  // pose no longer carries a curl of its own.
  const open: Finger =
    form === "relaxed" ? [35, 30, 20] : form === "fist" ? CURLED : [0, 0, 0];
  const others: Finger = form === "point" ? CURLED : open;
  const folded: boolean = form === "fist" || form === "point";
  // A flat hand lays the thumb in the palm's plane beside the forefinger:
  // the rig's rest thumb stands palmar of the knuckles' plane (its neutral
  // stops where its skin clears the hand's), and carrying it back by
  // `FLAT_THUMB` degrees of retroposition brings its tip to within 3 mm of
  // that plane on the small woman and the average man, so a palm laid flat
  // on a floor or a face does not sink its thumb. A bridge keeps the thumb
  // at that neutral, palmar of the knuckles and spread from the
  // forefinger, so it reaches the line beside the forefinger's tip.
  const metacarpal: number = form === "flat" ? FLAT_THUMB : 0;
  const proximal: number = folded ? 40 : form === "relaxed" ? 25 : 0;
  const distal: number = folded ? 50 : form === "relaxed" ? 25 : 0;
  return side === "left"
    ? {
        leftIndexProximal: [open[0], 0, 0],
        leftIndexIntermediate: [open[1], 0, 0],
        leftIndexDistal: [open[2], 0, 0],
        leftMiddleProximal: [others[0], 0, 0],
        leftMiddleIntermediate: [others[1], 0, 0],
        leftMiddleDistal: [others[2], 0, 0],
        leftRingProximal: [others[0], 0, 0],
        leftRingIntermediate: [others[1], 0, 0],
        leftRingDistal: [others[2], 0, 0],
        leftLittleProximal: [others[0], 0, 0],
        leftLittleIntermediate: [others[1], 0, 0],
        leftLittleDistal: [others[2], 0, 0],
        leftThumbMetacarpal: [metacarpal, 0, 0],
        leftThumbProximal: [proximal, 0, 0],
        leftThumbDistal: [distal, 0, 0],
      }
    : {
        rightIndexProximal: [open[0], 0, 0],
        rightIndexIntermediate: [open[1], 0, 0],
        rightIndexDistal: [open[2], 0, 0],
        rightMiddleProximal: [others[0], 0, 0],
        rightMiddleIntermediate: [others[1], 0, 0],
        rightMiddleDistal: [others[2], 0, 0],
        rightRingProximal: [others[0], 0, 0],
        rightRingIntermediate: [others[1], 0, 0],
        rightRingDistal: [others[2], 0, 0],
        rightLittleProximal: [others[0], 0, 0],
        rightLittleIntermediate: [others[1], 0, 0],
        rightLittleDistal: [others[2], 0, 0],
        rightThumbMetacarpal: [metacarpal, 0, 0],
        rightThumbProximal: [proximal, 0, 0],
        rightThumbDistal: [distal, 0, 0],
      };
}

/**
 * A finger's flexion at its three joints, degrees, from the knuckle on.
 */
type Finger = readonly [number, number, number];

/**
 * A finger curled into the fist.
 */
const CURLED: Finger = [85, 95, 90];

/**
 * The flat hand's thumb carpometacarpal flexion, degrees: the retroposition
 * that lays the rest thumb in the palm's plane (measured on the rig: the thumb
 * tip 22-26 mm palmar of the knuckles' plane at 0, 3 mm at this angle), inside
 * the joint's admitted -25 (`AutoMovieEngineDefaultHumanoidRom`).
 */
const FLAT_THUMB: number = -25;
