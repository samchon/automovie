import type { AutoMovieHumanoidBone, IAutoMovieAxisFrame, IAutoMovieRestFrame } from "@automovie/interface";

/**
 * A reversed axis at the rig's own rest.
 */
const REVERSED: IAutoMovieAxisFrame = { sign: -1, neutral: 0 };

/**
 * A left hand or finger segment, read on the hand's basis.
 */
const LEFT_HAND: IAutoMovieRestFrame = {
  flexion: REVERSED,
  abduction: REVERSED,
};

/**
 * A right leg's bone: abduction about Z and twist about Y.
 */
const RIGHT_LEG: IAutoMovieRestFrame = {
  abduction: REVERSED,
  twist: REVERSED,
};

/** Clinical rest-frame calibration of the canonical humanoid. */
export const HUMANOID_REST_FRAMES: Partial<
  Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
> = {
  // arms: flexion about Y and abduction about Z, except on the hand's basis;
  // upper arm twist about X turns the front of either arm downward: internal
  leftShoulder: { flexion: REVERSED },
  rightShoulder: { abduction: REVERSED },
  leftUpperArm: {
    flexion: REVERSED,
    twist: REVERSED,
    abduction: { sign: 1, neutral: 90 },
  },
  rightUpperArm: {
    abduction: { sign: -1, neutral: 90 },
    twist: REVERSED,
  },
  leftLowerArm: { flexion: REVERSED },
  rightLowerArm: { abduction: REVERSED },
  // hand and fingers: flexion about Z, abduction about Y
  leftHand: LEFT_HAND,
  leftThumbMetacarpal: LEFT_HAND,
  leftThumbProximal: LEFT_HAND,
  leftThumbDistal: LEFT_HAND,
  leftIndexProximal: LEFT_HAND,
  leftIndexIntermediate: LEFT_HAND,
  leftIndexDistal: LEFT_HAND,
  leftMiddleProximal: LEFT_HAND,
  leftMiddleIntermediate: LEFT_HAND,
  leftMiddleDistal: LEFT_HAND,
  leftRingProximal: LEFT_HAND,
  leftRingIntermediate: LEFT_HAND,
  leftRingDistal: LEFT_HAND,
  leftLittleProximal: LEFT_HAND,
  leftLittleIntermediate: LEFT_HAND,
  leftLittleDistal: LEFT_HAND,
  // legs: abduction about Z and twist about Y
  rightUpperLeg: RIGHT_LEG,
  rightLowerLeg: RIGHT_LEG,
  rightFoot: RIGHT_LEG,
  rightToes: RIGHT_LEG,
};
