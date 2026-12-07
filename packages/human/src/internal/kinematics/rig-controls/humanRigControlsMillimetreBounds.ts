import type {
  AutoMovieHumanPoseMillimetreChannel,
  IAutoMovieHumanRigControls,
} from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_MILLIMETRES } from "./HUMAN_RIG_CONTROLS_MILLIMETRES";
import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";

/**
 * Read the inclusive millimetre limits for a registered jaw travel path.
 * Throws for a path outside the jaw distance catalogue.
 */
export function humanRigControlsMillimetreBounds(
  path: AutoMovieHumanPoseMillimetreChannel,
): IAutoMovieHumanRigControls.IMillimetreBoundsResult {
  const row: HumanRigControlsCompiledChannel | undefined = HUMAN_RIG_CONTROLS_MILLIMETRES.get(
    path,
  );
  if (!row) throw new Error(`Unknown Human millimetre channel: ${path}`);
  return { minimum: row.minimum, maximum: row.maximum };
}
