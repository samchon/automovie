import { HUMAN_CAPTURE_HANGING_ELBOW } from "./HUMAN_CAPTURE_HANGING_ELBOW";
import { HUMAN_CAPTURE_SEATED_FLEXION } from "./HUMAN_CAPTURE_SEATED_FLEXION";
import type { HumanCaptureStance } from "./HumanCaptureStance";
import { gradeHumanCaptureJoint } from "./gradeHumanCaptureJoint";

const INDEX: HumanCaptureStance = { rightIndexProximal: [1], rightIndexIntermediate: [0.9], rightIndexDistal: [0.8] };
const MIDDLE: HumanCaptureStance = { rightMiddleProximal: [1], rightMiddleIntermediate: [0.9], rightMiddleDistal: [0.8] };
const RING: HumanCaptureStance = { rightRingProximal: [1], rightRingIntermediate: [0.9], rightRingDistal: [0.8] };
const LITTLE: HumanCaptureStance = { rightLittleProximal: [1], rightLittleIntermediate: [0.9], rightLittleDistal: [0.8] };
const THUMB: HumanCaptureStance = {
  rightThumbMetacarpal: [1, 0.5, 0.5], rightThumbProximal: [1], rightThumbDistal: [0.8],
};
const FIST_THUMB: HumanCaptureStance = {
  rightThumbMetacarpal: [1, -0.75, 0.85], rightThumbProximal: [1], rightThumbDistal: [0.8],
};

/** The forearm held forward, so that the trunk does not hide the hand. */
const HELD: HumanCaptureStance = { rightLowerArm: [0.6] };

/** Hip and knee of a seated person as shares of ranges of 120 and 150 degrees. */
const [HIP, KNEE]: readonly [number, number] = [HUMAN_CAPTURE_SEATED_FLEXION / 120, HUMAN_CAPTURE_SEATED_FLEXION / 150];

/**
 * The poses that the pictures of a person show, by name. A one-sided pose moves
 * the right side. `HUMAN_CAPTURE_TOUCHES` has the poses that a contact defines.
 */
export const HUMAN_CAPTURE_STANCES = {
  neutral: {},

  // A relaxed person. `neutral` is the pose in which the skin is bound, with open armpits, fingers and legs.
  standing: {
    UpperArm: [0, "relaxed", 0], LowerArm: [HUMAN_CAPTURE_HANGING_ELBOW / 150, null, null],
    UpperLeg: [null, "relaxed"], Foot: [null, "relaxed"],
    // Every finger points along the hand, so they lie side by side.
    IndexProximal: [null, 0], MiddleProximal: [null, 0], RingProximal: [null, 0], LittleProximal: [null, 0],
  },

  // Both sides, for the shape of the whole figure.
  "t-pose": { UpperArm: [0, 0.5, 0], LowerArm: [0, null, 0] },
  "arms-overhead": { UpperArm: [0.05, 0.95, -0.3], LowerArm: [0.1, null, 0] },
  "arms-overhead-twisted": { leftUpperArm: [0, 1, 0.67], rightUpperArm: [0, 1, -0.67] },
  "arms-abducted-twisted": { leftUpperArm: [0, 0.56, -0.9], rightUpperArm: [0, 0.56, 0.9] },
  "arms-behind-back": { Shoulder: [-0.8, 0], UpperArm: [-0.75, 0.12, -0.33], LowerArm: [0.5, null, 0.2] },
  "arms-forward-twisted": {
    Shoulder: [0.33], leftUpperArm: [0.64, 0.15, 0.53], rightUpperArm: [0.64, 0.15, -0.6], LowerArm: [0.37, null, 0],
  },
  "arms-adducted": { UpperArm: [0, 0, 0] },
  "elbows-flexed": { UpperArm: [0.14, 0.1, 0], LowerArm: [0.93, null, 0] },
  "forearms-twisted": {
    UpperArm: [0.1, 0.1, 0], leftLowerArm: [0.6, null, 0.95], rightLowerArm: [0.6, null, -0.95],
    leftHand: [0.43, 0], rightHand: [-0.38, 0],
  },
  "deep-squat": {
    spine: [0.25], chest: [0.25], UpperLeg: [0.98, 0.44, 0.33], LowerLeg: [1], Foot: [0.77, 0], UpperArm: [0.44, 0.06, 0],
  },
  seated: { UpperLeg: [0.75, 0.13, -0.11], LowerLeg: [0.6], UpperArm: [0.11, 0.08, 0], LowerArm: [0.5, null, 0] },
  "wide-split": { UpperLeg: [0.17, 1, -0.7], LowerLeg: [0.2], UpperArm: [0, 0.5, 0], LowerArm: [0, null, 0] },
  lunge: {
    leftUpperLeg: [0.38, 0.11, 0], leftLowerLeg: [0.95], leftFoot: [-0.7, 0], leftToes: [0.5],
    rightUpperLeg: [-0.83, 0.11, 0], rightLowerLeg: [0.37], rightFoot: [0.64, 0], rightToes: [0.44],
  },
  "spine-bent-twisted": {
    spine: [0.19, 0.23, 1], chest: [0.3, 0.32, 0.43],
    neck: [0.22, 0.25, 0.63], head: [0.18, 0.13, 0.32],
  },
  "spine-arched": {
    spine: [-0.6, 0, 0], chest: [-0.75, 0, 0], neck: [-0.5, 0, 0], head: [-0.36, 0, 0],
    UpperArm: [-0.33, 0.2, -0.22], LowerArm: [0.2, null, 0],
  },
  "fist-and-spread": {
    UpperArm: [0.25, 0.09, 0.11], leftLowerArm: [0.63, null, -0.28], rightLowerArm: [0.63, null, 0.22],
    leftHand: [0.36, 0], rightHand: [-0.25, 0],
    leftThumbMetacarpal: [1, -0.75, 0.85], leftThumbProximal: [1], leftThumbDistal: [0.67],
    leftIndexProximal: [0.94], leftIndexIntermediate: [0.83], leftIndexDistal: [0.72],
    leftMiddleProximal: [0.94], leftMiddleIntermediate: [0.83], leftMiddleDistal: [0.72],
    leftRingProximal: [0.94], leftRingIntermediate: [0.83], leftRingDistal: [0.72],
    leftLittleProximal: [0.94], leftLittleIntermediate: [0.83], leftLittleDistal: [0.72],
    rightThumbMetacarpal: [0.24, 0.94, -0.53], rightIndexProximal: [-0.22, 0.73], rightMiddleProximal: [-0.18, 0.13],
    rightRingProximal: [-0.22, -0.53], rightLittleProximal: [-0.27, -0.87],
  },
  "head-turned-jaw-open": {
    neck: [-0.08, 0, 0.25], head: [-0.08, 0, 0.26], jaw: [0.5, null, 0], leftEye: [-0.33, null, 0.55], rightEye: [-0.33, null, 0.55],
  },
  sprint: {
    spine: [0.15, -0.11, 1], chest: [0.25, -0.16, 0.43], neck: [-0.16, 0.1, -0.47], head: [-0.08, 0, -0.26],
    leftShoulder: [0.27], leftUpperArm: [0.42, 0.1, 0.17], leftLowerArm: [0.63, null, 0.28],
    rightShoulder: [-0.53], rightUpperArm: [-0.58, 0.1, -0.17], rightLowerArm: [0.53, null, -0.22],
    leftUpperLeg: [0.71, 0.22, -0.22], leftLowerLeg: [0.7], leftFoot: [0.38, 0],
    rightUpperLeg: [-0.73, 0.18, 0.22], rightLowerLeg: [0.37], rightFoot: [-0.5, 0],
  },

  // The right arm and hand.
  "arm-overhead-abduction": { rightUpperArm: [0, 1, 0] },
  // Raised through the front alone, the humerus turns half a revolution about itself.
  // Its joint admits less, so it gives the rest back.
  "arm-overhead-flexion": { rightShoulder: [0.33], rightUpperArm: [1, 0, -0.5] },
  "arm-forward": { rightShoulder: [0.33], rightUpperArm: [0.5, 0, 0] },
  "arm-backward": { rightShoulder: [-1, 0], rightUpperArm: [-1, 0.06, 0] },
  "arm-forward-adducted": { rightShoulder: [0.67], rightUpperArm: [0.5, -1, 0], rightLowerArm: [0.2] },
  "elbow-full-flexion": { rightUpperArm: [0.17, 0.08, 0], rightLowerArm: [1] },
  "forearm-pronated": { rightUpperArm: [0.11, 0.08, 0], rightLowerArm: [0.6, null, 1] },
  "forearm-supinated": { rightUpperArm: [0.11, 0.08, 0], rightLowerArm: [0.6, null, -1] },
  "wrist-flexion": { ...HELD, rightHand: [1, 0] },
  "wrist-extension": { ...HELD, rightHand: [-0.88, 0] },
  "wrist-radial": { ...HELD, rightHand: [0, 1] },
  "wrist-ulnar": { ...HELD, rightHand: [0, -1] },
  fist: { ...HELD, ...INDEX, ...MIDDLE, ...RING, ...LITTLE, ...FIST_THUMB },
  "hand-spread": {
    ...HELD, rightThumbMetacarpal: [-0.4, 1, -0.35], rightIndexProximal: [-0.33, 0.67],
    rightMiddleProximal: [-0.33, 0.1], rightRingProximal: [-0.33, -0.5], rightLittleProximal: [-0.33, -0.83],
  },
  "finger-curl-index": { ...HELD, ...INDEX },
  "finger-curl-middle": { ...HELD, ...MIDDLE },
  "finger-curl-ring": { ...HELD, ...RING },
  "finger-curl-little": { ...HELD, ...LITTLE },
  "thumb-opposition": { ...HELD, ...THUMB },

  // The trunk and the neck.
  "spine-flexion": { spine: [0.38], chest: [0.63] },
  "spine-extension": { spine: [-0.83], chest: [-1] },
  "spine-side-bend": { spine: [0, 0.71, 0], chest: [0, 0.8, 0] },
  "spine-twist": { spine: [0, 0, 1], chest: [0, 0, 0.71] },
  "neck-flexion": { neck: [0.89], head: [0.44] },
  "neck-extension": { neck: [-0.8], head: [-0.5] },
  "neck-side-bend": { neck: [0, 0.75, 0], head: [0, 0.38, 0] },
  "neck-rotation": { neck: [0, 0, 0.94], head: [0, 0, 0.96] },
  "chin-to-chest": { neck: [1], head: [1] },

  // The legs.
  "hip-flexion-limit-one": { rightUpperLeg: [1, 0, 0], rightLowerLeg: [0.8] },
  "hip-flexion-limit-both": { UpperLeg: [1, 0, 0], LowerLeg: [0.8] },
  "hip-abduction": { rightUpperLeg: [0, 1, 0] },
  "hip-rotation-external": { rightUpperLeg: [0.75, 0, 1], rightLowerLeg: [0.6] },
  "hip-rotation-internal": { rightUpperLeg: [0.75, 0, -1], rightLowerLeg: [0.6] },
  "hips-bent-slightly": { UpperLeg: [0.21], LowerLeg: [0.37], Foot: [-0.1], Toes: [0.19] },
  "hips-bent-square": { UpperLeg: [0.75], LowerLeg: [0.6] },
  "hips-bent-deeply": { UpperLeg: [0.79], LowerLeg: [0.8], Foot: [0.51] },
  "legs-crossed": {
    leftUpperLeg: [HIP, -0.63, 0], leftLowerLeg: [KNEE],
    rightUpperLeg: [HIP + 0.13, -0.73, 0.38], rightLowerLeg: [KNEE + 0.1],
  },
  "knee-full-flexion": { rightLowerLeg: [1], rightFoot: [-0.6, 0] },
  "knee-raised-flexion": { rightUpperLeg: [0.75, 0, 0], rightLowerLeg: [1] },
  "ankle-dorsiflexion-toes-curled": { rightFoot: [0.77, 0], rightToes: [-1] },
  "ankle-plantarflexion-toes-up": { rightFoot: [-1, 0], rightToes: [0.75] },

  ...gradeHumanCaptureJoint("rightUpperArm", "abduction", [0.05, 0.1, 0.25, 0.5, 0.75]),
  ...gradeHumanCaptureJoint("LowerLeg", "flexion", [0.33, 0.5, 0.6, 0.8, 1]),
  ...gradeHumanCaptureJoint("Foot", "flexion", [-1, 1]),
  ...gradeHumanCaptureJoint("Toes", "flexion", [-0.5, 0.5]),
} as const satisfies Readonly<Record<string, HumanCaptureStance>>;
