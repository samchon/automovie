/** Read the weight `W(s) = (1 - s)^3 (1 + 3 s + 6 s^2)`, two derivatives. */
export function createConstructionPortBandHermite(
  s: number,
): [number, number, number] {
  return [
    1 - s * s * s * (10 - 15 * s + 6 * s * s),
    -30 * s * s * (1 - 2 * s + s * s),
    -60 * s * (1 - 3 * s + 2 * s * s),
  ];
}
