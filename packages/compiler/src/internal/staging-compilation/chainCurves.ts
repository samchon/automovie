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
  const coefficients: number[] = [];
  let end: readonly number[] | null = null;
  for (const curve of curves) {
    const begin: readonly number[] = Array.from(
      { length: width },
      (_, component) => curve.coefficients[4 * component]!,
    );
    const turned: boolean =
      kind === "attitude" &&
        end !== null &&
        begin.reduce((sum, value, index) => sum + value * end![index]!, 0) < 0;
    const sign: number = turned ? -1 : 1;
    for (const coefficient of curve.coefficients)
      coefficients.push(sign * coefficient);
    end = endOf(curve).map((value) => sign * value);
  }
  return {
    kind,
    width,
    times: Float64Array.of(
      first.times[0]!,
      ...curves.flatMap((curve) => [...curve.times.subarray(1)]),
    ),
    coefficients: Float64Array.from(coefficients),
  };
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
