import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import type { Angles } from "./Angles";
import { keep } from "./keep";

/** The deep squat's own joints, the arms left to the palms' contacts. */
export const SQUAT: Angles = keep(
  GET_UP_POSES.squat.joints,
  (bone: string): boolean => !bone.endsWith("Arm"),
);
