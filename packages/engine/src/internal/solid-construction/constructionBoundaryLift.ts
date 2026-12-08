import type {
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

/*
 * Absence means the declared zero displacement; present lift needs all actual
 * orders.
 */
export function constructionBoundaryLift(
  layer: IAutoMovieLoftChain.ILayer,
  order: number,
): IAutoMovieResult<readonly number[]> {
  const rows: (number[] | undefined)[] = [
    layer.lift,
    layer.liftSlopes,
    layer.liftCurvatures,
  ];
  if (rows.every((row: number[] | undefined): boolean => row === undefined))
    return { success: true, value: [0, 0, 0] };
  const result: number[] = [];
  for (const row of rows) {
    if (row === undefined || row.length !== order)
      return {
        success: false,
        reason: "A shared native end needs actual complete lift2.",
      };
    for (let q: number = 0; q < row.length; q++)
      if (row[q] !== row[0])
        return {
          success: false,
          reason:
            "Different section orders do not support phase-dependent lift2.",
        };
    result.push(row[0]!);
  }
  return { success: true, value: result };
}
