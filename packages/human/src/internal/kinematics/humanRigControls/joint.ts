import type { AutoMovieHumanJointName } from "@automovie/interface";

import { isJoint } from "./isJoint";

export function joint(value: string): AutoMovieHumanJointName {
  if (!isJoint(value))
    throw new Error(`Unknown canonical Human joint: ${value}`);
  return value;
}
