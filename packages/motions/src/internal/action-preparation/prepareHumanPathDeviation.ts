import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanPathKey } from "../prepared-tracks/IHumanPathKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";

/** Compare a displayed path point with the curves through the fitted keys. */
export function prepareHumanPathDeviation(
  keys: readonly IHumanPathKey[],
): (t: number, read: IAutoMovieRigidTransform) => number {
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(
      prepareHumanCurve({
        type: "vector",
        keys: keys.map(
          ({
            type,
            time,
            point,
          }: IHumanPathKey): AutoMovieCoreMotionKeyCurve.IVectorKey => ({
            type,
            time,
            value: point,
          }),
        ),
      }),
    );
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(
      prepareHumanCurve({
        type: "rotation",
        keys: keys.map(
          ({
            type,
            time,
            rotation,
          }: IHumanPathKey): AutoMovieCoreMotionKeyCurve.IRotationKey => ({
            type,
            time,
            value: rotation,
          }),
        ),
      }),
    );
  return (t: number, read: IAutoMovieRigidTransform): number => {
    return Math.max(
      AutoMovieCoreVector3.distance(position(t), read.position) /
        AutoMovieCoreFilmTolerance.REFINEMENT,
      (AutoMovieCoreQuaternion.angle(rotation(t), read.rotation) * 180) /
        Math.PI /
        AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
    );
  };
}
