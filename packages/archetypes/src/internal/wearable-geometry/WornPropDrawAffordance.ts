/**
 * The worn props' affordance ids: `hold`, where a hand takes the item to put
 * it on; `brace`, where a second hand takes it opposite the hold to put it
 * on with both hands, which only the helmet builds; `wear`, the socket that
 * seats on the head, nose or wrist; `face`, the watch's upward dial, which
 * only the watch builds; and the spectacles' front `bridge` push, lateral
 * `rimLeft` and `rimRight` pinches, `templeLeft` and `templeRight` grips,
 * `templeTipLeft` and `templeTipRight` ends, and `leftHinge` and `rightHinge`
 * folds. A hat adds `frontBrim`, `leftBrim`, `crownTop` and `band`, and a watch
 * `bezel`, `clasp`, `crownPinch` and the `crown`, `minuteHand` and `hourHand`
 * joints.
 */
export type WornPropDrawAffordance =
  | "hold" | "grip"
  | "brace"
  | "wear"
  | "face"
  | "bridge"
  | "rimLeft"
  | "rimRight"
  | "templeLeft"
  | "templeRight"
  | "templeTipLeft"
  | "templeTipRight"
  | "leftHinge"
  | "rightHinge"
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
