/**
 * Ids of what the rig of every human figure states beside its links and joints.
 *
 * A link and the joint that leads to it have the id of their humanoid bone. A joint has
 * the axes `flexion`, `abduction` and `twist`, as far as it has them. The two upper arms
 * are balls with `x` forward, `y` to the right and `twist`.
 */
export namespace AutoMovieHumanRigIds {
  /** Chains that a motion can place. A digit begins at its hand. */
  export const ENDS = {
    leftHand: "leftHand",
    rightHand: "rightHand",
    leftHeel: "leftHeel",
    rightHeel: "rightHeel",
    leftToes: "leftToes",
    rightToes: "rightToes",
    head: "head",
    leftThumb: "leftThumb",
    leftIndex: "leftIndex",
    leftMiddle: "leftMiddle",
    leftRing: "leftRing",
    leftLittle: "leftLittle",
    rightThumb: "rightThumb",
    rightIndex: "rightIndex",
    rightMiddle: "rightMiddle",
    rightRing: "rightRing",
    rightLittle: "rightLittle",
  } as const;

  /** Surfaces that touch, bear or hold. `eyes` is the point between both eyes. */
  export const SITES = {
    leftPalm: "leftPalm",
    rightPalm: "rightPalm",
    leftSole: "leftSole",
    rightSole: "rightSole",
    leftHeel: "leftHeel",
    rightHeel: "rightHeel",
    leftToePads: "leftToePads",
    rightToePads: "rightToePads",
    eyes: "eyes",
    leftThumbTip: "leftThumbTip",
    leftIndexTip: "leftIndexTip",
    leftMiddleTip: "leftMiddleTip",
    leftRingTip: "leftRingTip",
    leftLittleTip: "leftLittleTip",
    rightThumbTip: "rightThumbTip",
    rightIndexTip: "rightIndexTip",
    rightMiddleTip: "rightMiddleTip",
    rightRingTip: "rightRingTip",
    rightLittleTip: "rightLittleTip",
  } as const;

  /** Turns that two joints divide: the trunk over spine and chest, the head over neck and head. */
  export const SHARES = {
    trunkFlexion: "trunkFlexion",
    trunkBend: "trunkBend",
    trunkTurn: "trunkTurn",
    headFlexion: "headFlexion",
    headBend: "headBend",
    headTurn: "headTurn",
  } as const;

  /** Keypoint pictures: the body with its hands, and the same with toes. */
  export const LANDMARKS = {
    body: "coco18",
    wholeBody: "coco-wholebody",
  } as const;

  /** The map that changes left and right. */
  export const MIRROR = "mirror" as const;

  /** The matter of every surface. */
  export const SKIN = "skin" as const;
}
