import type {
  AutoMovieHumanoidBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { HUMAN_CAPTURE_GIRDLE_ELEVATION } from "./HUMAN_CAPTURE_GIRDLE_ELEVATION";
import { HUMAN_CAPTURE_RIGHT_FINGERS } from "./HUMAN_CAPTURE_RIGHT_FINGERS";
import { HUMAN_CAPTURE_RIGHT_THUMB_CURL } from "./HUMAN_CAPTURE_RIGHT_THUMB_CURL";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { captureJointPose } from "./captureJointPose";
import { curlHumanCaptureFinger } from "./curlHumanCaptureFinger";
import { humanCaptureDialoguePoses } from "./humanCaptureDialoguePoses";
import { prepareHumanCaptureLimit } from "./prepareHumanCaptureLimit";

/**
 * The multi-joint poses of the whole-body inspection (#5118) that stress skin
 * beyond what one joint's sweep does, in clinical degrees.
 *
 * A one-sided pose moves the right side. The list
 * follows #5118's required behavior: the arm raised overhead, forward,
 * backward and forward with adduction at the clavicle. The contact and
 * dialogue subjects fit the hand across the chest. Include the elbow at full
 * flexion, the forearm pronated and supinated and the wrist in four
 * directions; the fist, the spread hand, each finger and the thumb; the spine
 * and neck in every direction; the hips flexed to the limit on one leg and on
 * both, abducted, rotated, in a deep squat and crossed; the knee at full
 * flexion, the ankle and the toes. Read full excursions from each side's
 * own limits. The accompanying joint angles stage the combined action.
 *
 * @param skeleton The prepared rig with clinical ranges in degrees.
 */
export function listHumanCaptureBodyCombinations(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
): IHumanCapturePoseEntry[] {
  const limit: ReturnType<typeof prepareHumanCaptureLimit> =
    prepareHumanCaptureLimit(skeleton);
  const dialogue: ReturnType<typeof humanCaptureDialoguePoses> =
    humanCaptureDialoguePoses(limit);
  return [
    { name: "neutral", joints: [] },
    dialogue.overhead,
    {
      name: "arm-overhead-flexion",
      // The girdle's abduction turns about an axis across the flexion
      // plane, so on a vertical arm it leans the humerus over the head.
      joints: [
        captureJointPose("rightShoulder", 10, 0, 0),
        captureJointPose(
          "rightUpperArm",
          limit("rightUpperArm", "flexion", "max"),
          0,
          // Raised through the front alone, the humerus turns half a
          // revolution about itself. Its joint admits 135 degrees, so it
          // gives the rest back.
          -45,
        ),
      ],
    },
    {
      name: "arm-forward",
      joints: [
        captureJointPose("rightShoulder", 10, 5, 0),
        captureJointPose("rightUpperArm", 90, 0, 0),
      ],
    },
    {
      name: "arm-backward",
      joints: [
        captureJointPose("rightShoulder", -15, 0, 0),
        captureJointPose("rightUpperArm", -60, 10, 0),
      ],
    },
    // Keep the historical adduction control at its original index. Its
    // hand stays on the right. The contact and dialogue subjects fit the
    // palm to the opposite chest on the actual prepared surface.
    {
      name: "arm-forward-adducted",
      joints: [
        captureJointPose("rightShoulder", 20, 5, 0),
        captureJointPose("rightUpperArm", 90, limit("rightUpperArm", "abduction", "min"), 0),
        captureJointPose("rightLowerArm", 30),
      ],
    },
    {
      name: "arms-overhead-twisted",
      joints: [
        captureJointPose("leftShoulder", 0, HUMAN_CAPTURE_GIRDLE_ELEVATION, 0),
        captureJointPose("rightShoulder", 0, HUMAN_CAPTURE_GIRDLE_ELEVATION, 0),
        captureJointPose(
          "leftUpperArm",
          0,
          limit("leftUpperArm", "abduction", "max") -
            HUMAN_CAPTURE_GIRDLE_ELEVATION,
          60,
        ),
        captureJointPose(
          "rightUpperArm",
          0,
          limit("rightUpperArm", "abduction", "max") -
            HUMAN_CAPTURE_GIRDLE_ELEVATION,
          -60,
        ),
      ],
    },
    {
      name: "arm-abducted-twisted",
      joints: [
        captureJointPose("rightShoulder", 0, 10, 0),
        captureJointPose("rightUpperArm", 0, 90, 80),
        captureJointPose("leftShoulder", 0, 10, 0),
        captureJointPose("leftUpperArm", 0, 90, -80),
      ],
    },
    {
      name: "elbow-full-flexion",
      joints: [
        captureJointPose("rightUpperArm", 30, 15, 0),
        captureJointPose(
          "rightLowerArm",
          limit("rightLowerArm", "flexion", "max"),
        ),
      ],
    },
    {
      name: "forearm-pronated",
      joints: [
        captureJointPose("rightUpperArm", 20, 15, 0),
        captureJointPose("rightLowerArm", 90, null, 90),
      ],
    },
    {
      name: "forearm-supinated",
      joints: [
        captureJointPose("rightUpperArm", 20, 15, 0),
        captureJointPose("rightLowerArm", 90, null, -90),
      ],
    },
    {
      name: "wrist-flexion",
      joints: [
        captureJointPose("rightLowerArm", 90),
        captureJointPose("rightHand", limit("rightHand", "flexion", "max"), 0, 0),
      ],
    },
    {
      name: "wrist-extension",
      joints: [
        captureJointPose("rightLowerArm", 90),
        captureJointPose("rightHand", -70, 0, 0),
      ],
    },
    {
      name: "wrist-radial",
      joints: [
        captureJointPose("rightLowerArm", 90),
        captureJointPose("rightHand", 0, limit("rightHand", "abduction", "max"), 0),
      ],
    },
    {
      name: "wrist-ulnar",
      joints: [
        captureJointPose("rightLowerArm", 90),
        captureJointPose("rightHand", 0, limit("rightHand", "abduction", "min"), 0),
      ],
    },
    {
      name: "fist",
      joints: [
        captureJointPose("rightLowerArm", 90),
        ...HUMAN_CAPTURE_RIGHT_FINGERS.flatMap(curlHumanCaptureFinger),
        ...HUMAN_CAPTURE_RIGHT_THUMB_CURL,
      ],
    },
    {
      name: "hand-spread",
      joints: [
        captureJointPose("rightLowerArm", 90),
        captureJointPose(
          "rightThumbMetacarpal",
          -10,
          limit("rightThumbMetacarpal", "abduction", "max"),
          -10,
        ),
        captureJointPose("rightIndexProximal", -15, 20, 0),
        captureJointPose("rightMiddleProximal", -15, 3, 0),
        captureJointPose("rightRingProximal", -15, -15, 0),
        captureJointPose("rightLittleProximal", -15, -25, 0),
      ],
    },
    ...HUMAN_CAPTURE_RIGHT_FINGERS.map(
      (
        finger: readonly AutoMovieHumanoidBone[],
        index: number,
      ): IHumanCapturePoseEntry => ({
        name: `finger-curl-${["index", "middle", "ring", "little"][index]!}`,
        joints: [
          captureJointPose("rightLowerArm", 90),
          ...curlHumanCaptureFinger(finger),
        ],
      }),
    ),
    {
      name: "thumb-opposition",
      joints: [
        captureJointPose("rightLowerArm", 90),
        ...HUMAN_CAPTURE_RIGHT_THUMB_CURL,
      ],
    },
    {
      name: "spine-flexion",
      joints: [
        captureJointPose("spine", 30),
        captureJointPose("chest", 25),
        captureJointPose("upperChest", 15),
      ],
    },
    {
      name: "spine-extension",
      joints: [
        captureJointPose("spine", -25),
        captureJointPose("chest", -20),
        captureJointPose("upperChest", -15),
      ],
    },
    {
      name: "spine-side-bend",
      joints: [
        captureJointPose("spine", 0, 25, 0),
        captureJointPose("chest", 0, 20, 0),
        captureJointPose("upperChest", 0, 15, 0),
      ],
    },
    {
      name: "spine-twist",
      joints: [
        captureJointPose("spine", 0, 0, 25),
        captureJointPose("chest", 0, 0, 30),
        captureJointPose("upperChest", 0, 0, 20),
      ],
    },
    {
      name: "neck-flexion",
      joints: [captureJointPose("neck", 40), captureJointPose("head", 20)],
    },
    {
      name: "neck-extension",
      joints: [captureJointPose("neck", -40), captureJointPose("head", -25)],
    },
    dialogue.tilt,
    {
      name: "neck-rotation",
      joints: [
        captureJointPose("neck", 0, 0, 50),
        captureJointPose("head", 0, 0, 30),
      ],
    },
    {
      name: "hip-flexion-limit-one",
      joints: [
        captureJointPose(
          "rightUpperLeg",
          limit("rightUpperLeg", "flexion", "max"),
          0,
          0,
        ),
        captureJointPose("rightLowerLeg", 120),
      ],
    },
    {
      name: "hip-flexion-limit-both",
      joints: [
        captureJointPose(
          "leftUpperLeg",
          limit("leftUpperLeg", "flexion", "max"),
          0,
          0,
        ),
        captureJointPose(
          "rightUpperLeg",
          limit("rightUpperLeg", "flexion", "max"),
          0,
          0,
        ),
        captureJointPose("leftLowerLeg", 120),
        captureJointPose("rightLowerLeg", 120),
      ],
    },
    {
      name: "hip-abduction",
      joints: [
        captureJointPose(
          "rightUpperLeg",
          0,
          limit("rightUpperLeg", "abduction", "max"),
          0,
        ),
      ],
    },
    {
      name: "hip-rotation-external",
      joints: [
        captureJointPose("rightUpperLeg", 90, 0, 45),
        captureJointPose("rightLowerLeg", 90),
      ],
    },
    {
      name: "hip-rotation-internal",
      joints: [
        captureJointPose("rightUpperLeg", 90, 0, -45),
        captureJointPose("rightLowerLeg", 90),
      ],
    },
    dialogue.squat,
    {
      name: "legs-crossed",
      joints: [
        captureJointPose("leftUpperLeg", 85, 0, 0),
        captureJointPose("leftLowerLeg", 85),
        captureJointPose("rightUpperLeg", 95, -25, 10),
        captureJointPose("rightLowerLeg", 100),
      ],
    },
    {
      name: "knee-full-flexion",
      joints: [
        captureJointPose(
          "rightLowerLeg",
          limit("rightLowerLeg", "flexion", "max"),
        ),
        captureJointPose("rightFoot", -30, 0, 0),
      ],
    },
    {
      name: "ankle-dorsiflexion-toes-curled",
      joints: [
        captureJointPose("rightFoot", 30, 0, 0),
        captureJointPose("rightToes", limit("rightToes", "flexion", "min"), 0, 0),
      ],
    },
    {
      name: "ankle-plantarflexion-toes-up",
      joints: [
        captureJointPose("rightFoot", -50, 0, 0),
        captureJointPose("rightToes", 60, 0, 0),
      ],
    },
  ];
}
