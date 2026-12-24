import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

/**
 * The places in the open span from 0 to `seconds` at which a cubic passes a value.
 *
 * Between two turns it only rises or only falls, so each part holds at most one, which is
 * halved to the last bit. A value that it only touches at a turn is not passed.
 */
export function cubicCrossings(
  cubic: Float64Array,
  seconds: number,
  value: number,
): readonly number[] {
  const { cubicTurns, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const borders: readonly number[] = [
    0,
    ...cubicTurns(cubic, 0, 0, seconds),
    seconds,
  ];
  const found: number[] = [];
  for (const [index, to] of borders.slice(1).entries()) {
    let [low, high]: [number, number] = [borders[index]!, to];
    const [from, end]: [number, number] = [
      cubicValue(cubic, 0, low) - value,
      cubicValue(cubic, 0, high) - value,
    ];
    if (from * end >= 0) {
      if (end === 0 && to < seconds) found.push(to);
      continue;
    }
    for (
      let middle: number = (low +
      high) /
      2;
      middle > low && middle < high;
      middle = (low +
      high) / 2
    )
      if ((cubicValue(cubic, 0, middle) - value) * from > 0) low = middle;
      else high = middle;
    found.push(high);
  }
  return found;
}
