/**
 * The worn props' affordance ids: `grip`, where a hand takes the item to put
 * it on; `supportGrip`, where a second hand takes it opposite the grip to put it
 * on with both hands, which only the helmet builds; `wear`, the socket that
 * seats on the head, nose or wrist; `face`, the watch's upward dial, which
 * only the watch builds; and the spectacles' `bridgePush`, lateral
 * `leftRimGrip` and `rightRimGrip`, `leftTempleGrip` and `rightTempleGrip`,
 * the ends `leftTempleTip` and `rightTempleTip`, and the folding joints
 * `leftTemple` and `rightTemple`. A hat adds `frontBrim`, `leftBrim`, `crownTop` and `band`, and a watch
 * `bezel`, `clasp`, `crownPinch` and the `crown`, `minuteHand` and `hourHand`
 * joints.
 */
export type WornPropDrawAffordance =
  | "grip"
  | "supportGrip"
  | "wear"
  | "face"
  | "bridgePush"
  | "leftRimGrip"
  | "rightRimGrip"
  | "leftTempleGrip"
  | "rightTempleGrip"
  | "leftTempleTip"
  | "rightTempleTip"
  | "leftTemple"
  | "rightTemple"
  | "frontBrim"
  | "leftBrim"
  | "crownTop"
  | "band"
  | "bezel"
  | "clasp"
  | "crownPinch"
  | "crown"
  | "minuteHand"
  | "hourHand";
