import type { IAutoMovieLoftPhaseSource, IAutoMovieViewConic } from "@automovie/interface";

/*
 * Validate explicit prepared rows without selecting geometry by registration
 * identity.
 */
export function validate(at: IAutoMovieLoftPhaseSource.IStation): void {
  const count: number = at.source.curves.length;
  if (
    count < 2 ||
    at.weights.length !== 3 ||
    !at.weights.every(
      (row: readonly number[]): boolean => row.length === count,
    ) ||
    at.source.curves.some(
      (curve: IAutoMovieViewConic.ICurve): boolean =>
        curve.failure !== null || curve.quarters.length !== 4,
    )
  )
    throw new Error("native phase station has malformed explicit source data");
}
