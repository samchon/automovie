import { AutoMovieGeometryBinary64Operations as B } from "@automovie/geometry";

/**
 * Find whether the prepared landing reaches pad height before touchdown.
 *
 * Klumpp's integrated quadratic is u (b1 + b3 u² + b4 u³), with
 * u the normalized time-to-go. Factor out touchdown at u = 0.
 * A zero sink leaves a linear factor after removing u³. With positive
 * sink, the cubic quotient's only possible interior minimum is at
 * -2 b3 / (3 b4). Clear its positive denominator and check its sign
 * on the exact dyadic coefficient grid.
 */
export function landingClearanceSign(
  b1: number,
  b3: number,
  b4: number,
): -1 | 0 | 1 {
  if (b1 === 0) {
    const start: number = b3 + b4;
    if (b3 < 0 || start < 0) return -1;
    return start === 0 ? 0 : 1;
  }
  if (b3 >= 0 && b4 >= 0) return 1;
  const [linear, cubic, quartic]: bigint[] = B.finiteBinary64Grid([b1, b3, b4]);
  const start: bigint = linear! + cubic! + quartic!;
  if (start < 0n) return -1;
  if (cubic! < 0n && -2n * cubic! < 3n * quartic!) {
    const minimum: bigint = 27n * linear! * quartic! ** 2n + 4n * cubic! ** 3n;
    if (minimum <= 0n) return minimum < 0n ? -1 : 0;
  }
  return start === 0n ? 0 : 1;
}
