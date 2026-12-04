import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IBars } from "./IBars";
import type { ITurn } from "./ITurn";

/**
 * Pitch the neck and the head in the trunk's sagittal plane by held angles, a
 * carriage rather than a target.
 * Parameter bars: The current bars.
 * Parameter neck: Degrees the neck turns about the trunk's lateral axis at its
 * root, positive lowering it.
 * Parameter head: Degrees the head turns further about the same axis at the moved
 * poll, positive lowering the muzzle.
 * Returns: The turns.
 */
export function pitched(bars: IBars, neck: number, head: number): ITurn {
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bars.body,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const pitch: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(lateral);
  return {
    neck: pitch(neck),
    head: pitch(neck + head),
  };
}
