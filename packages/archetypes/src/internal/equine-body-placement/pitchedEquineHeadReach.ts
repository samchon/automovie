import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EQUINE_LATERAL } from "./EQUINE_LATERAL";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";

/**
 * Pitch the neck and the head in the trunk's sagittal plane by held angles, a
 * carriage rather than a target.
 * @param bars The current bars.
 * @param neck Degrees the neck turns about the trunk's lateral axis at its
 * root, positive lowering it.
 * @param head Degrees the head turns further about the same axis at the moved
 * poll, positive lowering the muzzle.
 * @returns The turns.
 */
export function pitchedEquineHeadReach(
  bars: IEquineHeadReachBars,
  neck: number,
  head: number,
): IEquineHeadReachTurn {
  const lateral: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    bars.body,
    EQUINE_LATERAL,
  );
  const pitch: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(lateral);
  return {
    neck: pitch(neck),
    head: pitch(neck + head),
  };
}
