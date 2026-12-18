import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { Angles } from "./Angles";

/** Both hands laid flat for bearing. */
export const FLAT: Angles = {
  ...HumanHandShape("left", "flat"),
  ...HumanHandShape("right", "flat"),
};
