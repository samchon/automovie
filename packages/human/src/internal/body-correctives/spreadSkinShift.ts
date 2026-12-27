/**
 * Lay the shifts of some vertices into a list of all, which keeps what its other vertices have.
 *
 * @param shift Three numbers for each of the vertices.
 * @param all Three numbers for every vertex of the skin. It is changed and returned.
 */
export function spreadSkinShift(
  shift: Float64Array,
  vertices: Int32Array,
  all: Float64Array,
): Float64Array {
  vertices.forEach((v, k) => {
    for (let d: number = 0; d < 3; ++d) all[3 * v + d] = shift[3 * k + d]!;
  });
  return all;
}
