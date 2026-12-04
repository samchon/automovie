import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GROUP_FIXED_TRANSLATION_CELL as FIXED } from "./HUMAN_GROUP_FIXED_TRANSLATION_CELL";
import type { IHumanGroupTranslation as ITranslation } from "./IHumanGroupTranslation";
import { prepareHumanGroupCurveCells as prepareCurveCells } from "./prepareHumanGroupCurveCells";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";

/** Bind the displayed translation and its polynomial cells on film seconds. */
export function prepareHumanGroupTranslation(
  curve: IAutoMovieMotionHumanPreparedCurve | undefined,
  start: number,
): ITranslation {
  if (curve === undefined || curve.times.length === 1)
    return { keys: [], offset: () => ZERO, cell: () => FIXED };
  const read: (time: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(curve);
  const origin: IAutoMovieVector3 = read(start);
  return {
    ...prepareCurveCells(curve),
    offset: (time): IAutoMovieVector3 => {
      const current: IAutoMovieVector3 = read(time);
      return {
        x: current.x - origin.x,
        y: current.y - origin.y,
        z: current.z - origin.z,
      };
    },
  };
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
