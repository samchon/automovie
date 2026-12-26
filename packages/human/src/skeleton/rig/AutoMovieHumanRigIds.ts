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

  /**
   * Surfaces that touch, bear or hold.
   *
   * `eyes` is the point between both eyes. The last group are the other regions
   * of the surface, with their side in front. `leftUpperArmOuter` is its region
   * `upperArmLeft`, because the arm itself has the shorter name, and `leftShoulderTop` is
   * `shoulderLeft`, whose shorter name belongs to a bone.
   */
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
    leftEyelid: "leftEyelid",
    rightEyelid: "rightEyelid",
    leftLashLine: "leftLashLine",
    rightLashLine: "rightLashLine",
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

    crown: "crown",
    forehead: "forehead",
    face: "face",
    noseBridge: "noseBridge",
    nose: "nose",
    mouth: "mouth",
    chin: "chin",
    leftJaw: "leftJaw",
    rightJaw: "rightJaw",
    leftCheek: "leftCheek",
    rightCheek: "rightCheek",
    leftTemple: "leftTemple",
    rightTemple: "rightTemple",
    leftEar: "leftEar",
    rightEar: "rightEar",
    headBack: "headBack",
    throat: "throat",
    nape: "nape",
    leftNeck: "leftNeck",
    rightNeck: "rightNeck",
    sternum: "sternum",
    leftChest: "leftChest",
    rightChest: "rightChest",
    solarPlexus: "solarPlexus",
    abdomen: "abdomen",
    liver: "liver",
    spleen: "spleen",
    leftRibs: "leftRibs",
    rightRibs: "rightRibs",
    upperBack: "upperBack",
    leftBack: "leftBack",
    rightBack: "rightBack",
    yoke: "yoke",
    lowerBack: "lowerBack",
    leftKidney: "leftKidney",
    rightKidney: "rightKidney",
    groin: "groin",
    seat: "seat",
    leftPocketFront: "leftPocketFront",
    rightPocketFront: "rightPocketFront",
    leftHip: "leftHip",
    rightHip: "rightHip",
    leftShoulderTop: "leftShoulderTop",
    rightShoulderTop: "rightShoulderTop",
    leftUpperArmOuter: "leftUpperArmOuter",
    rightUpperArmOuter: "rightUpperArmOuter",
    leftUpperArmFront: "leftUpperArmFront",
    rightUpperArmFront: "rightUpperArmFront",
    leftUpperArmInner: "leftUpperArmInner",
    rightUpperArmInner: "rightUpperArmInner",
    leftElbow: "leftElbow",
    rightElbow: "rightElbow",
    leftForearm: "leftForearm",
    rightForearm: "rightForearm",
    leftWrist: "leftWrist",
    rightWrist: "rightWrist",
    leftHandBack: "leftHandBack",
    rightHandBack: "rightHandBack",
    leftThumbPad: "leftThumbPad",
    rightThumbPad: "rightThumbPad",
    leftIndexPad: "leftIndexPad",
    rightIndexPad: "rightIndexPad",
    leftMiddlePad: "leftMiddlePad",
    rightMiddlePad: "rightMiddlePad",
    leftRingPad: "leftRingPad",
    rightRingPad: "rightRingPad",
    leftLittlePad: "leftLittlePad",
    rightLittlePad: "rightLittlePad",
    leftThighFront: "leftThighFront",
    rightThighFront: "rightThighFront",
    leftThighOuter: "leftThighOuter",
    rightThighOuter: "rightThighOuter",
    leftThighInner: "leftThighInner",
    rightThighInner: "rightThighInner",
    leftKnee: "leftKnee",
    rightKnee: "rightKnee",
    leftShin: "leftShin",
    rightShin: "rightShin",
    leftCalf: "leftCalf",
    rightCalf: "rightCalf",
    leftFootTop: "leftFootTop",
    rightFootTop: "rightFootTop",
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
