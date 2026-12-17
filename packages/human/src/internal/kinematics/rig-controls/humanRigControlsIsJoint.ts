import type { AutoMovieHumanJointName } from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_CATALOGUE } from "./HUMAN_RIG_CONTROLS_CATALOGUE";
import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";

/**
 * Check whether a string names a registered Human joint. Use this type guard
 * when an unknown value should return false.
 */
export function humanRigControlsIsJoint(
  value: string,
): value is AutoMovieHumanJointName {
  return JOINTS.has(value);
}

/**
 * Exact expanded joint names from the same canonical source, with no body cache.
 */
const JOINTS: ReadonlySet<string> = new Set(
  HUMAN_RIG_CONTROLS_CATALOGUE.map(
    (row: HumanRigControlsCompiledChannel): string => row.bone,
  ),
);
