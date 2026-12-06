import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { GestureJointAngles } from "./GestureJointAngles";
import { ZERO } from "./ZERO";

/**
 * Write one bone's delta, or add it to the bone's angles.
 */
export function write(
  joints: GestureJointAngles,
  additive: boolean,
  bone: AutoMovieHumanoidBone,
  flexion: number,
  abduction: number,
  twist: number,
): void {
  if (additive) {
    const was: readonly [number, number, number] = joints[bone] ?? ZERO;
    joints[bone] = [was[0] + flexion, was[1] + abduction, was[2] + twist];
  } else joints[bone] = [flexion, abduction, twist];
}
