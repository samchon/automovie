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
import type { IHumanCarriedCouplingFitRead } from "./placement/IHumanCarriedCouplingFitRead";

/**
 * A straddling carry wraps the borne knees outside the bearer's thighs. This
 * measures the two gaps in the bearer's pelvis frame using the hip socket
 * separation and measured thickness of the touching segments. The thighs can
 * swing while the bearer walks without pulling a carried knee through a hip.
 * The sternum and the hands still use their own contacts.
 */
export function prepareHumanCarriedStraddleGaps(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
): (reading: IHumanCarriedCouplingFitRead) => number[] {
  const width: number =
    bearer.measure.hipHalfWidth +
    bearer.measure.thighRadius +
    borne.measure.shankRadius;
  const knees: readonly IKnee[] = HUMAN_CARRIED_STRADDLE_KNEES.map(
    (knee: AutoMovieHumanoidBone, index: number): IKnee => ({
      bone: AutoMovieEngineBoneIndex[knee],
      sign: index === 0 ? 1 : -1,
    }),
  );
  return (reading: IHumanCarriedCouplingFitRead): number[] => {
    const hips: IAutoMovieResolvedBone =
      reading.theirs[AutoMovieEngineBoneIndex.hips]!;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      hips.worldRotation,
    );
    return knees.map(({ bone, sign }: IKnee): number => {
      const point: IAutoMovieVector3 = reading.fit.place(
        reading.mine[bone]!.worldPosition,
      );
      return (
        width -
        sign *
          AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(point, hips.worldPosition),
          ).x
      );
    });
  };
}

/**
 * A borne knee: its bone's index and the side of the pelvis it lies on.
 */
interface IKnee {
  bone: number;
  sign: number;
}
