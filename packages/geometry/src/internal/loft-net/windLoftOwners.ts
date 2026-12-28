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
  const count: number = owners.length;
  const roots: Int32Array = new Int32Array(count);
  for (let i: number = 0; i < count; ++i) roots[i] = i;
  const rootOf = (id: number): number => {
    let root: number = id;
    while (roots[root] !== root) {
      roots[root] = roots[roots[root]!]!;
      root = roots[root]!;
    }
    return root;
  };
  /** Edges of a rim, each from the face beside it (packed as from, to pairs). */
  const rims: number[] = [];
  for (let f: number = 0; f < indices.length; f += 3) {
    const a: number = indices[f]!;
    const b: number = indices[f + 1]!;
    const c: number = indices[f + 2]!;
    const oa: number = owners[a]!;
    const ob: number = owners[b]!;
    const oc: number = owners[c]!;
    if (oa === ob && ob === oc) continue;
    if (oa === ob) {
      rims.push(a, b);
      roots[rootOf(a)] = rootOf(b);
    } else if (ob === oc) {
      rims.push(b, c);
      roots[rootOf(b)] = rootOf(c);
    } else if (oc === oa) {
      rims.push(c, a);
      roots[rootOf(c)] = rootOf(a);
    }
  }
  const sums: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < rims.length; i += 2) {
    const one: number = rims[i]!;
    const other: number = rims[i + 1]!;
    const share: number = charts[2 * other + 1]! - charts[2 * one + 1]!;
    sums[rootOf(one)]! += share - Math.round(share);
  }
  const out: Int32Array = new Int32Array(count);
  for (let id: number = 0; id < count; ++id) out[id] = Math.round(sums[rootOf(id)]!);
  return out;
}
