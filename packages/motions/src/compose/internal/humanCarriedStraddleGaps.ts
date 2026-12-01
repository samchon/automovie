import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CARRIED_STRADDLE_KNEES } from "./HUMAN_CARRIED_STRADDLE_KNEES";
import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";

/*
 * A straddling carry wraps the borne knees outside the bearer's thighs. This
 * measures the two gaps in the bearer's pelvis frame using the hip socket
 * separation and measured thickness of the touching segments. The thighs can
 * swing while the bearer walks without pulling a carried knee through a hip.
 * The sternum and the hands still use their own contacts.
 */
export function humanCarriedStraddleGaps(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
  reading: IHumanCarriedCouplingFitRead,
): number[] {
  const hips: IAutoMovieResolvedBone =
    reading.theirs[AutoMovieEngineBoneIndex.hips]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hips.worldRotation,
  );
  const width: number =
    bearer.measure.hipHalfWidth +
    bearer.measure.thighRadius +
    borne.measure.shankRadius;
  return HUMAN_CARRIED_STRADDLE_KNEES.map(
    (knee: AutoMovieHumanoidBone, index: number): number => {
      const point: IAutoMovieVector3 = reading.fit.place(
        reading.mine[AutoMovieEngineBoneIndex[knee]]!.worldPosition,
      );
      return (
        width -
        (index === 0 ? 1 : -1) *
          AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(point, hips.worldPosition),
          ).x
      );
    },
  );
}
