import type { AutoMovieHumanJointName } from "@automovie/interface";

import type { CompiledChannel } from "./CompiledChannel";
import { CATALOGUE } from "./CATALOGUE";

export function isJoint(value: string): value is AutoMovieHumanJointName {
  return JOINTS.has(value);
}

/*
 * Exact expanded joint names from the same canonical source, with no body cache.
 */
const JOINTS: ReadonlySet<string> = new Set(
  CATALOGUE.map((row: CompiledChannel): string => row.bone),
);
