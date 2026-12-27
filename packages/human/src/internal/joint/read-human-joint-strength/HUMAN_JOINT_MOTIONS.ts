import type { ClinicalAxis } from "../../humanoid-rom/ClinicalAxis";

type Motions = Partial<Record<ClinicalAxis, readonly [string, string]>>;

const HIP: Motions = {
  flexion: ["hipFlexion", "hipExtension"],
  abduction: ["hipAbduction", "hipAdduction"],
  twist: ["hipExternalRotation", "hipInternalRotation"],
};
const KNEE: Motions = { flexion: ["kneeFlexion", "kneeExtension"] };
const ANKLE: Motions = {
  flexion: ["ankleDorsiflexion", "anklePlantarflexion"],
};
const SHOULDER: Motions = {
  abduction: ["shoulderAbduction", "shoulderAdduction"],
};
const ELBOW: Motions = { flexion: ["elbowFlexion", "elbowExtension"] };
const WRIST: Motions = { flexion: ["wristFlexion", "wristExtension"] };

/**
 * The clinical channels whose strength was measured, by the bone the joint moves: the
 * motion toward the channel's clinical maximum, then toward its minimum. The
 * rig's clinical signs (`HUMAN_JOINT_LIMITS`, `HUMANOID_REST_FRAMES`) put
 * flexion positive at the hip, knee and elbow, abduction positive at the hip
 * and shoulder, external rotation positive at the hip, dorsiflexion positive
 * at the ankle and palmar flexion positive at the wrist.
 */
export const HUMAN_JOINT_MOTIONS: Partial<Record<string, Motions>> = {
  leftUpperLeg: HIP,
  rightUpperLeg: HIP,
  leftLowerLeg: KNEE,
  rightLowerLeg: KNEE,
  leftFoot: ANKLE,
  rightFoot: ANKLE,
  leftUpperArm: SHOULDER,
  rightUpperArm: SHOULDER,
  leftLowerArm: ELBOW,
  rightLowerArm: ELBOW,
  leftHand: WRIST,
  rightHand: WRIST,
};
