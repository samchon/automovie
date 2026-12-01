import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { readPreparedRotation } from "../../perform/internal/readPreparedRotation";
import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import type { IHumanPathKey } from "./IHumanPathKey";
import { keyHumanPath } from "./keyHumanPath";
import { prepareHumanCurve } from "./prepareHumanCurve";

/*
 * How far the curves the evaluator reads through a rigid path's keys lie from
 * the path at a second, in shares of the film's refinement: the larger of the
 * place's and the rotation's.
 */
export function prepareHumanPathError(
  path: (seconds: number) => IAutoMovieRigidTransform,
  times: readonly number[],
): (seconds: number) => number {
  const keys: readonly IHumanPathKey[] = keyHumanPath(path, times);
  const position: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: keys.map(
      (key: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type: key.type,
        time: key.time,
        value: key.point,
      }),
    ),
  });
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "rotation",
    keys: keys.map(
      (key: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: key.type,
        time: key.time,
        value: key.rotation,
      }),
    ),
  });
  return (seconds: number): number => {
    const read: IAutoMovieRigidTransform = path(seconds);
    return Math.max(
      AutoMovieEngineVector3.distance(
        readPreparedVector(position, seconds),
        read.position,
      ) / AutoMovieEngineFilmTolerance.REFINEMENT,
      (AutoMovieEngineQuaternion.angle(
        readPreparedRotation(rotation, seconds),
        read.rotation,
      ) *
        180) /
        Math.PI /
        AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
    );
  };
}
