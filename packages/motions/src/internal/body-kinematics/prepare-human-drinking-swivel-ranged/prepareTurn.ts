/**
 * A plane direction turned by an angle, radians.
 */
export function prepareTurn(
  by: number,
): (h: readonly [number, number]) => [number, number] {
  const cos: number = Math.cos(by);
  const sin: number = Math.sin(by);
  return (h: readonly [number, number]): [number, number] => [
    h[0] * cos - h[1] * sin,
    h[0] * sin + h[1] * cos,
  ];
}
