/**
 * Lay directions on the square of an unfolded octahedron, two signed 16-bit numbers
 * each. A triple of zeros gives the middle of the square.
 *
 * Where the fold of the lower half brings one axis to zero, and at the four corners
 * of the south pole, opposite signs stand for the same direction. The positive one
 * is given, so each direction of the grid has one pair.
 *
 * @reference [A Survey of Efficient Representations for Independent Unit
 * Vectors](https://jcgt.org/published/0003/02/01/): the octahedral mapping
 */
export function encodeDirections(
  directions: ArrayLike<number>,
): Int16Array<ArrayBuffer> {
  const pairs: Int16Array<ArrayBuffer> = new Int16Array(
    2 * Math.floor(directions.length / 3),
  );
  for (let i: number = 0, at: number = 0; at < pairs.length; i += 3, at += 2) {
    const x: number = directions[i]!;
    const y: number = directions[i + 1]!;
    const z: number = directions[i + 2]!;
    const sum: number = Math.abs(x) + Math.abs(y) + Math.abs(z);
    if (sum === 0) continue;
    const u: number = x / sum;
    const v: number = y / sum;
    const below: boolean = z < 0;
    let first: number = whole(
      below ? (1 - Math.abs(v)) * (u >= 0 ? 1 : -1) : u,
    );
    let second: number = whole(
      below ? (1 - Math.abs(u)) * (v >= 0 ? 1 : -1) : v,
    );
    if (Math.abs(first) === 32767) second = Math.abs(second);
    if (Math.abs(second) === 32767) first = Math.abs(first);
    pairs[at] = first;
    pairs[at + 1] = second;
  }
  return pairs;
}

function whole(share: number): number {
  return Math.max(-32767, Math.min(32767, Math.round(share * 32767)));
}
