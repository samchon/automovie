import { AutoMovieGeometryMath } from "@automovie/geometry";
/** The IEEE 754 binary16 pattern nearest a number, ties to even. */
export function encodeHumanTableHalf(value: number): number {
  const size: number = Math.abs(value);
  const exponent: number = Math.max(-14, Math.floor(Math.log2(size)));
  const scaled: number = size * AutoMovieGeometryMath.pow(2, 10 - exponent);
  const down: number = Math.floor(scaled);
  const rest: number = scaled - down;
  // Below 1024 the exponent is the lowest and its field is zero. A fraction
  // that rounds past its field carries into the exponent.
  const bits: number =
    down +
    (rest > 0.5 || (rest === 0.5 && down % 2 === 1) ? 1 : 0) +
    1024 * (exponent + 14);
  if (!(bits < 31 * 1024))
    throw new Error(`${value} has no finite half precision value.`);
  return value < 0 ? bits + 32_768 : bits;
}
