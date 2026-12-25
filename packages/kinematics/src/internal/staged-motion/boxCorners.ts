/** The eight corners of a box, x, y, z in turn. */
export function boxCorners(
  least: ArrayLike<number>,
  most: ArrayLike<number>,
): Float64Array {
  return Float64Array.from({ length: 24 }, (_, at) => {
    const axis: number = at % 3;
    return ((at - axis) / 3) & (1 << axis) ? most[axis]! : least[axis]!;
  });
}
