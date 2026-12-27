/**
 * Tell in binary64 on which side of a bound a triangle lies.
 *
 * A height over the bound sums four terms of at most five roundings of 2^-53 each. Beyond 2^-49
 * of their magnitudes its sign is therefore the exact one. A form past the range of binary64
 * compares as unsure.
 *
 * @param bound The affine form of the bound. Its scale may be any positive number.
 * @returns Reads the nine coordinates of a triangle. It gives 1 where every corner lies within
 *   the bound, -1 where every corner lies outside, and 0 where only a cut can tell.
 */
export function sideOfGarmentBound(
  bound: readonly [bigint, bigint, bigint, bigint],
): (skin: readonly number[]) => -1 | 0 | 1 {
  const [x, y, z, offset] = bound.map(
    Number,
  ) as [number, number, number, number];
  const corner = (skin: readonly number[], at: number): -1 | 0 | 1 => {
    const [a, b, c]: [number, number, number] = [
      x * skin[at]!,
      y * skin[at + 1]!,
      z * skin[at + 2]!,
    ];
    const height: number = a + b + c + offset;
    const rounding: number = (Math.abs(a) +
      Math.abs(b) +
      Math.abs(c) +
      Math.abs(offset)) /
      562_949_953_421_312;
    return height > rounding ? 1 : height < -rounding ? -1 : 0;
  };
  return (skin) => {
    const first: -1 | 0 | 1 = corner(skin, 0);
    return first !== 0 && corner(skin, 3) === first && corner(skin, 6) === first
      ? first
      : 0;
  };
}
