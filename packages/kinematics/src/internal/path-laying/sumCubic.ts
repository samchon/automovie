/** Integral of a cubic from 0 to some metres. */
export function sumCubic([a, b, c, d]: Float64Array, ahead: number): number {
  return ahead * (a! + ahead * (b! / 2 + ahead * (c! / 3 + (ahead * d!) / 4)));
}
