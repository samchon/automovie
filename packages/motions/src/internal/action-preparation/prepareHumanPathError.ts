import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanPathKey } from "../prepared-tracks/IHumanPathKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareKeyHumanPath } from "../prepared-tracks/prepareKeyHumanPath";

/**
 * How far the curves the evaluator reads through a rigid path's keys lie from
 * the path at a second, in shares of the film's refinement: the larger of the
 * place's and the rotation's.
 */
export function prepareHumanPathError(
  path: (t: number) => IAutoMovieRigidTransform,
  stops?: readonly number[],
): (times: readonly number[]) => (t: number) => number {
  const key: (times: readonly number[]) => IHumanPathKey[] =
    prepareKeyHumanPath(path, stops);
  return (times: readonly number[]): ((t: number) => number) => {
    const keys: readonly IHumanPathKey[] = key(times);
    const position: (t: number) => IAutoMovieVector3 =
      prepareReadPreparedVector(
        prepareHumanCurve({
          type: "vector",
          keys: keys.map(
            ({
              type,
              time,
              point,
            }: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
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
            }: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type,
              time,
              value: rotation,
            }),
          ),
        }),
      );
    return (t: number): number => {
      const read: IAutoMovieRigidTransform = path(t);
      return Math.max(
        AutoMovieEngineVector3.distance(position(t), read.position) /
          AutoMovieEngineFilmTolerance.REFINEMENT,
        (AutoMovieEngineQuaternion.angle(rotation(t), read.rotation) * 180) /
          Math.PI /
          AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
      );
    };
  };
}
