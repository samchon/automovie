import type { AutoMovieHumanPoseDegreeChannel, IAutoMovieHumanPose, IAutoMovieHumanRigControls } from "@automovie/interface";

import { scalar } from "./scalar";
import type { CompiledChannel } from "./CompiledChannel";
import { ANGLES } from "./ANGLES";

export function bounds(
  path: AutoMovieHumanPoseDegreeChannel,
  pose?: IAutoMovieHumanPose,
): IAutoMovieHumanRigControls.IBoundsResult {
  const row: CompiledChannel | undefined = ANGLES.get(path);
  if (!row) throw new Error(`Unknown Human degree channel: ${path}`);
  const flexion: CompiledChannel | undefined =
    pose && path.endsWith(".knee.rotation")
      ? ANGLES.get(path.replace("rotation", "flexion"))
      : undefined;
  const scale: number =
    flexion && pose
      ? Math.min(
          1,
          Math.max(
            0,
            Math.max(
              flexion.minimum,
              Math.min(flexion.maximum, scalar(pose, flexion)),
            ) / 90,
          ),
        )
      : 1;
  return { minimum: row.minimum * scale, maximum: row.maximum * scale };
}
