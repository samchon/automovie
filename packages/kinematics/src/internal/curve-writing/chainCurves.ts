import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Write curves that follow each other without a gap as one curve.
 *
 * Two attitudes that differ in the sign of all four numbers are the same one, so each is
 * written on the side of the one before it. Then no later sum with it turns around.
 *
 * @param curves In order of time, at least one, each beginning at the end of the last.
 */
export function chainCurves(
  curves: readonly IAutoMovieStagedCurve[],
): IAutoMovieStagedCurve {
  const first: IAutoMovieStagedCurve = curves[0]!;
  if (curves.length === 1) return first;
  const { kind, width } = first;
  const pieces: number = curves.reduce((sum: number, { times }): number => sum + times.length - 1, 0);
  const times: Float64Array = new Float64Array(pieces + 1);
  const coefficients: Float64Array = new Float64Array(4 * width * pieces);
  times[0] = first.times[0]!;
  let piece: number = 0;
  let end: readonly number[] | null = null;
  for (const curve of curves) {
    const at: number = 4 * width * piece;
    times.set(curve.times.subarray(1), piece + 1);
    coefficients.set(curve.coefficients, at);
    piece += curve.times.length - 1;
    if (kind !== "attitude") continue;
    const turned: boolean = end !== null &&
      end.reduce((sum: number, value: number, index: number): number => sum + curve.coefficients[4 * index]! * value, 0) < 0;
    if (turned)
      for (let index: number = at; index < 4 * width * piece; ++index) coefficients[index] = -coefficients[index]!;
    end = turned ? endOf(curve).map((value) => -value) : endOf(curve);
  }
  return { kind, width, times, coefficients };
}

function endOf(
  { times, width, coefficients }: IAutoMovieStagedCurve,
): readonly number[] {
  const piece: number = times.length - 2;
  const u: number = times[piece + 1]! - times[piece]!;
  return Array.from({ length: width }, (_, component): number => {
    const at: number = 4 * (width * piece + component);
    return coefficients[at]! + u * (coefficients[at + 1]! + u * (coefficients[at + 2]! + u * coefficients[at + 3]!));
  });
}
