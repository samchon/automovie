import type { AutoMovieHumanJointName } from "@automovie/interface";

import { humanRigControlsIsJoint } from "./humanRigControlsIsJoint";

/**
 * Admit an exact canonical Human joint name from a string. Returns the input
 * spelling as the joint name. Throws for an unregistered value.
 */
export function humanRigControlsJoint(value: string): AutoMovieHumanJointName {
  if (!humanRigControlsIsJoint(value))
    throw new Error(`Unknown canonical Human joint: ${value}`);
  return value;
}
