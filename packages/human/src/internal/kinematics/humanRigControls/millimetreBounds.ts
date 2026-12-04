import type { AutoMovieHumanPoseMillimetreChannel, IAutoMovieHumanRigControls } from "@automovie/interface";

import type { CompiledChannel } from "./CompiledChannel";
import { MILLIMETRES } from "./MILLIMETRES";

export function millimetreBounds(
  path: AutoMovieHumanPoseMillimetreChannel,
): IAutoMovieHumanRigControls.IMillimetreBoundsResult {
  const row: CompiledChannel | undefined = MILLIMETRES.get(path);
  if (!row) throw new Error(`Unknown Human millimetre channel: ${path}`);
  return { minimum: row.minimum, maximum: row.maximum };
}
