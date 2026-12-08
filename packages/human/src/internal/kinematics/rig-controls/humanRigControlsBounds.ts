import type {
  AutoMovieHumanPoseDegreeChannel,
  IAutoMovieHumanPose,
  IAutoMovieHumanRigControls,
} from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_ANGLES } from "./HUMAN_RIG_CONTROLS_ANGLES";
import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";
import { humanRigControlsScalar } from "./humanRigControlsScalar";

/**
 * Read the limits of a registered angular control, in degrees. For knee
 * rotation, a supplied pose scales both endpoints by the same-side flexion
 * divided by 90 and bounded to [0, 1]. Without a pose, returns the nominal
 * interval. Throws for an unknown angular path.
 */
export function humanRigControlsBounds(
  path: AutoMovieHumanPoseDegreeChannel,
  pose?: IAutoMovieHumanPose,
): IAutoMovieHumanRigControls.IBoundsResult {
  const row: HumanRigControlsCompiledChannel | undefined = HUMAN_RIG_CONTROLS_ANGLES.get(
    path,
  );
  if (!row) throw new Error(`Unknown Human degree channel: ${path}`);
  const flexion: HumanRigControlsCompiledChannel | undefined =
    pose && path.endsWith(".knee.rotation")
      ? HUMAN_RIG_CONTROLS_ANGLES.get(path.replace("rotation", "flexion"))
      : undefined;
  const scale: number =
    flexion && pose
      ? Math.min(
          1,
          Math.max(
            0,
            Math.max(
              flexion.minimum,
              Math.min(flexion.maximum, humanRigControlsScalar(pose, flexion)),
            ) / 90,
          ),
        )
      : 1;
  return { minimum: row.minimum * scale, maximum: row.maximum * scale };
}
