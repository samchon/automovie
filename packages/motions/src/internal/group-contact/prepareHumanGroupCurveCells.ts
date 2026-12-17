import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareFindPreparedSegment } from "../prepared-track-sampling/prepareFindPreparedSegment";
import { HUMAN_GROUP_FIXED_TRANSLATION_CELL as FIXED } from "./HUMAN_GROUP_FIXED_TRANSLATION_CELL";
import type { IHumanGroupCurveCells as ICurveCells } from "./IHumanGroupCurveCells";
import type { IHumanGroupTranslationCell as ITranslationCell } from "./IHumanGroupTranslationCell";

/**
 * Split a prepared translation curve into its polynomial cells; outside its
 * keys a member does not translate.
 */
export function prepareHumanGroupCurveCells(
  curve: IAutoMovieMotionHumanPreparedCurve,
): ICurveCells {
  const find: (time: number) => number = prepareFindPreparedSegment(curve);
  const { times, degree, coefficients } = curve;
  const stride: number = degree + 1;
  const cells: readonly ITranslationCell[] = times.slice(0, -1).map(
    (second, i): ITranslationCell => ({
      origin: second,
      axes: [0, 1, 2].map((axis): readonly number[] => {
        const start: number = (3 * i + axis) * stride;
        return coefficients.slice(start, start + stride);
      }),
    }),
  );
  return {
    keys: times,
    cell: (time): ITranslationCell =>
      time < times[0]! || time >= times.at(-1)! ? FIXED : cells[find(time)]!,
  };
}
