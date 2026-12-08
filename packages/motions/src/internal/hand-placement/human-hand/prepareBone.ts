import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/**
 * The bone a surface rides: a digit's tip and pad ride its distal phalanx,
 * every other surface the hand.
 * Parameter side: The hand.
 * Returns: The reader of a surface's bone.
 */
export function prepareBone(
  side: AutoMovieHumanSide,
): (surface: IAutoMovieMotionHumanHand.Surface) => AutoMovieHumanoidBone {
  const left: boolean = side === "left";
  return (
    surface: IAutoMovieMotionHumanHand.Surface,
  ): AutoMovieHumanoidBone => {
    switch (surface) {
      case "thumbTip":
      case "thumbPad":
        return left ? "leftThumbDistal" : "rightThumbDistal";
      case "indexTip":
      case "indexPad":
        return left ? "leftIndexDistal" : "rightIndexDistal";
      case "middleTip":
      case "middlePad":
        return left ? "leftMiddleDistal" : "rightMiddleDistal";
      case "ringTip":
      case "ringPad":
        return left ? "leftRingDistal" : "rightRingDistal";
      case "littleTip":
      case "littlePad":
        return left ? "leftLittleDistal" : "rightLittleDistal";
      case "palm":
      case "grip":
      case "fist":
      case "handBack":
      case "wrist":
        return left ? "leftHand" : "rightHand";
    }
  };
}
