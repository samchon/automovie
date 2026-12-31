import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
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
  const pieces: number = curves.reduce(
    (sum: number, { times }): number => sum + times.length - 1,
    0,
  );
  const times: Float64Array = new Float64Array(pieces + 1);
  const coefficients: Float64Array = new Float64Array(4 * width * pieces);
  let piece: number = 0;
  let duration = 0;
  let { terminal } = curves.at(-1)!;
  for (const curve of curves) {
    const at = 4 * width * piece;
    const seam = times[piece];
    times.set(curve.times, piece);
    // The end that is already written owns the common second, including its sign at zero.
    if (piece > 0) times[piece] = seam!;
    coefficients.set(curve.coefficients, at);
    const next = piece + curve.times.length - 1;
    if (kind === "attitude" && piece > 0) {
      // Evaluate the preceding piece as written, after its own choice of sign.
      let dot = 0;
      for (let axis = 0; axis < width; ++axis) {
        const end = AutoMovieGeometryCubicPieceOperations.cubicValue(
          coefficients,
          at - 4 * (width - axis),
          duration,
        );
        dot += coefficients[at + 4 * axis]! * end;
      }
      if (dot < 0) {
        if (next === pieces && terminal) terminal = terminal.map((v) => -v);
        for (let index = at; index < 4 * width * next; ++index)
          coefficients[index] = -coefficients[index]!;
      }
    }
    piece = next;
    if (kind === "attitude")
      duration = curve.times.at(-1)! - curve.times.at(-2)!;
  }
  return { kind, width, times, coefficients, ...(terminal && { terminal }) };
}
