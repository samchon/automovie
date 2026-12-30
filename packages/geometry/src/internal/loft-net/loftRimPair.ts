/** Open arcs on the same two parts move together whichever skin comes first. */
export function loftRimPair(a: number, b: number): string {
  return a < b ? `${a},${b}` : `${b},${a}`;
}
