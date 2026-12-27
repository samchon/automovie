/**
 * Count how often the rim of an owner's faces goes round its part, for every vertex on one.
 *
 * A limb that comes out of a body has a rim that goes round it once. That of a lump which
 * only bulges from the body goes round nothing. It is positive where the rim goes round as
 * the turns grow, with the owner's faces at its right as seen from outside.
 *
 * @param charts Station and turn of every vertex on its owner.
 */
export function windLoftOwners(
  indices: Uint32Array,
  owners: Int32Array,
  charts: Float64Array,
): Int32Array {
  const roots: Int32Array = Int32Array.from(owners.keys());
  const rootOf = (id: number): number => {
    let root: number = id;
    while (roots[root] !== root) {
      roots[root] = roots[roots[root]!]!;
      root = roots[root]!;
    }
    return root;
  };
  /** Edges of a rim, each from the face beside it. */
  const rims: (readonly [from: number, to: number])[] = [];
  for (let f: number = 0; f < indices.length; f += 3)
    for (let i: number = 0; i < 3; ++i) {
      const [one, other, third] = [
        indices[f + i]!,
        indices[f + (i + 1) % 3]!,
        indices[f + (i + 2) % 3]!,
      ];
      if (owners[one] !== owners[other] || owners[one] === owners[third])
        continue;
      rims.push([one, other]);
      roots[rootOf(one)] = rootOf(other);
    }
  const sums: Float64Array = new Float64Array(owners.length);
  for (const [one, other] of rims) {
    const share: number = charts[2 * other + 1]! - charts[2 * one + 1]!;
    sums[rootOf(one)]! += share - Math.round(share);
  }
  return Int32Array.from(owners.keys(), (id) => Math.round(sums[rootOf(id)]!));
}
