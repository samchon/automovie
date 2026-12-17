import type {
  AutoMovieHumanPoseChannel,
  IAutoMovieHumanPose,
  IAutoMovieHumanPoseClamp,
} from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_ANGLES } from "./HUMAN_RIG_CONTROLS_ANGLES";
import { HUMAN_RIG_CONTROLS_MILLIMETRES } from "./HUMAN_RIG_CONTROLS_MILLIMETRES";
import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";
import { humanRigControlsScalar } from "./humanRigControlsScalar";

/**
 * Read the applied value of one Human pose control in clinical degrees or jaw
 * millimetres. Supply the original pose and clamp records from the same
 * evaluation. An omitted control reads as zero. Validates every clamp record
 * and throws for an unknown path, malformed value, duplicate path or a
 * receipt inconsistent with the pose.
 */
export function humanRigControlsReadApplied(
  pose: IAutoMovieHumanPose,
  path: AutoMovieHumanPoseChannel,
  clamped: readonly IAutoMovieHumanPoseClamp[],
): number {
  const selected: HumanRigControlsCompiledChannel | undefined =
    HUMAN_RIG_CONTROLS_ANGLES.get(path) ??
      HUMAN_RIG_CONTROLS_MILLIMETRES.get(path);
  if (!selected) throw new Error(`Unknown canonical Human channel: ${path}`);
  let value: number = humanRigControlsScalar(pose, selected);
  const seen: Set<string> = new Set();
  for (const clamp of clamped) {
    const row: HumanRigControlsCompiledChannel | undefined =
      HUMAN_RIG_CONTROLS_ANGLES.get(clamp.path) ??
        HUMAN_RIG_CONTROLS_MILLIMETRES.get(clamp.path);
    if (
      !row ||
      seen.has(clamp.path) ||
      clamp.requested === clamp.applied ||
      clamp.requested !== humanRigControlsScalar(pose, row)
    )
      throw new Error(`Inconsistent Human clamp receipt: ${clamp.path}`);
    seen.add(clamp.path);
    if (clamp.path === path) value = clamp.applied;
  }
  return value;
}
