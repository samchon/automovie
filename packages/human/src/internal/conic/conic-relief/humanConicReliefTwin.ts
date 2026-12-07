import type {
  IAutoMovieHumanConicRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_CONIC_RELIEF_STORED } from "./HUMAN_CONIC_RELIEF_STORED";

/**
 * A net's twin across the median plane: the original's stations, rows, columns and heights with every row's columns in the other
 * order, under the twin's own name, window and directions.
 *
 * @param original The net fitted on one side.
 * @param own The twin's name, phase window and directions.
 */
export function humanConicReliefTwin(
  original: IAutoMovieLoftRelief,
  own: Omit<IAutoMovieHumanConicRelief.ITwin, "twin">,
): IAutoMovieLoftRelief {
  if ((original.turn === undefined) !== (own.turn === undefined))
    throw new Error(
      "twin: " +
        own.name +
        " and " +
        original.name +
        " do not both turn their cast",
    );
  if (original.shift !== undefined)
    throw new Error(
      "twin: " +
        original.name +
        " carries a station map, which no twin reflects",
    );
  // A direction field's angles turn toward the original's own `turn`; the twin's would need them reflected with its window, which no
  // twin does yet, and copied as they are they would cast the twin's height across the median plane.
  if (original.bearing !== undefined)
    throw new Error(
      "twin: " +
        original.name +
        " carries a direction field, which no twin reflects",
    );
  const { rows, columns }: IAutoMovieLoftRelief = original;
  const heights: number[] = new Array<number>(rows * columns);
  for (let a: number = 0; a < rows; ++a)
    for (let b: number = 0; b < columns; ++b)
      heights[a * columns + b] =
        original.heights[a * columns + (columns - 1 - b)]!;
  return {
    name: own.name,
    stations: original.stations,
    phases: own.phases,
    axis: own.axis,
    ...(own.turn === undefined ? {} : { turn: own.turn }),
    rows,
    columns,
    heights: Object.defineProperty(heights, HUMAN_CONIC_RELIEF_STORED, {
      value: 0,
    }),
  };
}
