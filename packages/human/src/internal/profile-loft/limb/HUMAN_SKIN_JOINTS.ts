import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";

/** Every joint round which the skin of a person is drawn. */
export const HUMAN_SKIN_JOINTS: readonly string[] = [
  "hips",
  "spine",
  "chest",
  "neck",
  "atlas",
  "jaw",
  "leftEye",
  "rightEye",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  ...[...Object.values(HUMAN_FINGER_FORMS), ...Object.values(HUMAN_TOE_FORMS)].flatMap((
    { joints },
  ) => joints).filter((
    name,
  ) => name !== "leftCalcaneus"),
];
