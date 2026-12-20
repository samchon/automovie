/**
 * The cubic Hermite basis on the unit interval, or its derivative of `order`
 * in `u`: the weights of the value and slope at 0, then at 1. A caller in an
 * inner loop passes its own `out`.
 */
export function cubicHermiteBasis(
  u: number,
  order: 0 | 1 | 2,
  out: [number, number, number, number] = [0, 0, 0, 0],
): [number, number, number, number] {
  const u2: number = u * u;
  if (order === 0) {
    const u3: number = u2 * u;
    out[0] = 2 * u3 - 3 * u2 + 1;
    out[1] = u3 - 2 * u2 + u;
    out[2] = -2 * u3 + 3 * u2;
    out[3] = u3 - u2;
  } else if (order === 1) {
    out[0] = 6 * u2 - 6 * u;
    out[1] = 3 * u2 - 4 * u + 1;
    out[2] = -6 * u2 + 6 * u;
    out[3] = 3 * u2 - 2 * u;
  } else {
    out[0] = 12 * u - 6;
    out[1] = 6 * u - 4;
    out[2] = -12 * u + 6;
    out[3] = 6 * u - 2;
  }
  return out;
}
