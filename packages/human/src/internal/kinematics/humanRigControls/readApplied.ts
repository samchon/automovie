import type { AutoMovieHumanPoseChannel, IAutoMovieHumanPose, IAutoMovieHumanPoseClamp } from "@automovie/interface";

import { scalar } from "./scalar";
import type { CompiledChannel } from "./CompiledChannel";
import { ANGLES } from "./ANGLES";
import { MILLIMETRES } from "./MILLIMETRES";

export function readApplied(
  pose: IAutoMovieHumanPose,
  path: AutoMovieHumanPoseChannel,
  clamped: readonly IAutoMovieHumanPoseClamp[],
): number {
  const selected: CompiledChannel | undefined =
    ANGLES.get(path) ?? MILLIMETRES.get(path);
  if (!selected) throw new Error(`Unknown canonical Human channel: ${path}`);
  let value: number = scalar(pose, selected);
  const seen: Set<string> = new Set();
  for (const clamp of clamped) {
    const row: CompiledChannel | undefined =
      ANGLES.get(clamp.path) ?? MILLIMETRES.get(clamp.path);
    if (
      !row ||
      seen.has(clamp.path) ||
      clamp.requested === clamp.applied ||
      clamp.requested !== scalar(pose, row)
    )
      throw new Error(`Inconsistent Human clamp receipt: ${clamp.path}`);
    seen.add(clamp.path);
    if (clamp.path === path) value = clamp.applied;
  }
  return value;
}
