import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

/**
 * List the seconds inside a piece at which a cubic passes a value, rising.
 *
 * Between two turns a cubic runs one way, so halving finds the only passage there to the
 * last bit.
 */
export function cubicLevels(
  coefficients: Float64Array,
  seconds: number,
  level: number,
): number[] {
  const below = (second: number): boolean =>
    AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 0, second) <
      level;
  const places: readonly number[] = [
    0,
    ...AutoMovieGeometryCubicPieceOperations.cubicTurns(coefficients, 0, 0, seconds),
    seconds,
  ];
  const found: number[] = [];
  for (let index: number = 1; index < places.length; ++index) {
    let from: number = places[index - 1]!;
    let to: number = places[index]!;
    const begins: boolean = below(from);
    if (begins === below(to)) continue;
    for (
      let middle: number = (from +
      to) /
      2;
      from < middle && middle < to;
      middle = (from +
      to) / 2
    ) {
      if (below(middle) === begins) from = middle;
      else to = middle;
    }
    found.push(to);
  }
  return found;
}
