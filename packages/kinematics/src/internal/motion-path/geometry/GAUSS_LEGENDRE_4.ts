/** Four-point Gauss-Legendre nodes on [-1, 1] and weights, exact for polynomials to degree seven. */
export const GAUSS_LEGENDRE_4: readonly (readonly [number, number])[] = [-1, 1].flatMap(
  (side: number) =>
    [-1, 1].map((outer: number): readonly [number, number] => [
      side * Math.sqrt(3 / 7 + (outer * 2 * Math.sqrt(6 / 5)) / 7),
      (18 - outer * Math.sqrt(30)) / 36,
    ]),
);
