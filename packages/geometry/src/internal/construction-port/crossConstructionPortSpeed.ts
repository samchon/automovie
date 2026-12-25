import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import { expBinary64, logBinary64 } from "../binary64/binary64Operations";

const periodicConstructionPortField = AutoMovieGeometryConstructionPortOperations.periodicConstructionPortField;

/**
 * Periodic field of one side's column cross speeds.
 *
 * A speed must stay positive between columns. Log interpolation preserves every
 * measured column speed when the ordinary cubic overshoots zero.
 *
 * @param values Measured cross speed at each column, in column order.
 * @returns The ordinary periodic cubic when it stays positive or a value is not
 *   a positive finite speed; otherwise the exponential of the periodic cubic of
 *   the logarithms.
 */
export function crossConstructionPortSpeed(
  values: number[],
): IAutoMovieConstructionPortField.IField {
  const field: IAutoMovieConstructionPortField.IField =
    periodicConstructionPortField(values);
  if (
    field.bounds[0] > 0 ||
    values.some((value: number): boolean => value <= 0)
  )
    return field;
  const logarithm: IAutoMovieConstructionPortField.IField =
    periodicConstructionPortField(values.map(logBinary64));
  const exponentiate = ([low, high]: readonly [number, number]): [
    number,
    number,
  ] => [expBinary64(low), expBinary64(high)];
  const bounds: [number, number] = exponentiate(logarithm.bounds);
  const rates: number[] = logarithm.slopes.flatMap((rate: number): number[] =>
    bounds.map((value: number): number => value * rate),
  );
  return {
    bounds,
    slopes: [Math.min(...rates), Math.max(...rates)],
    range: (from: number, to: number): [number, number] =>
      exponentiate(logarithm.range(from, to)),
    at: (clock: number): [number, number, number] => {
      const [value, first, second]: [number, number, number] =
        logarithm.at(clock);
      const speed: number = expBinary64(value);
      return [speed, speed * first, speed * (second + first * first)];
    },
  };
}
