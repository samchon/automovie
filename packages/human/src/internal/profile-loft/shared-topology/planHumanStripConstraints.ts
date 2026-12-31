import type { IHumanJoinStrip } from "./IHumanJoinStrip";

interface IConstraints {
  readonly allows: (i: number, j: number) => boolean;
  readonly complete?: (indices: number[]) => void;
}

/**
 * Recover the ordered path of transverse edges from the oriented
 * triangles. Each step consumes one boundary edge. A rail fixes its
 * step, and a protected triangle fixes both of its transverse edges.
 * The other portions of the annulus can be tiled independently.
 */
export function planHumanStripConstraints(
  strip: IHumanJoinStrip,
  original: Uint32Array,
  eligible: (v: number) => boolean,
  protectedEdge: (a: number, b: number) => boolean,
  key: (a: number, b: number) => number,
  partners?: Int32Array,
): IConstraints | undefined {
  const { first, second } = strip;
  const m: number = first.length, n: number = second.length;
  const length: number = m + n;
  const outer: Set<number> = new Set(first);
  const next: Map<number, number> = new Map();
  for (let k: number = 0; k < original.length; k += 3) {
    for (let j: number = 0; j < 3; ++j) {
      const a: number = original[k + j]!;
      const b: number = original[k + (j + 1) % 3]!;
      if (!outer.has(a) && outer.has(b)) {
        next.set(key(a, b), original[k + (j + 2) % 3]!);
        break;
      }
    }
  }
  if (next.size !== length) return undefined;
  const required: Int32Array = new Int32Array(length + 1).fill(-1);
  const hold = (i: number, j: number): boolean => {
    if (i < 0 || i > m || j < 0 || j > n) return false;
    const at: number = i + j;
    if (required[at] !== -1 && required[at] !== i) return false;
    required[at] = i;
    return true;
  };
  let i: number = 0, j: number = 0;
  while (i + j < length) {
    const a: number = first[i % m]!, b: number = second[j % n]!;
    const c: number | undefined = next.get(key(a, b));
    if (c === undefined) return undefined;
    const fixed: boolean = !eligible(a) || !eligible(b) || !eligible(c);
    if ((fixed || protectedEdge(a, b)) && !hold(i, j)) return undefined;
    if (i < m && first[(i + 1) % m] === c) ++i;
    else if (j < n && second[(j + 1) % n] === c) ++j;
    else return undefined;
    if (fixed && !hold(i, j)) return undefined;
  }

  const allows = (a: number, b: number): boolean => required[a + b] === -1 || required[a + b] === a;
  if (!partners) return { allows };

  // A central strip reflects into itself. Its phase meridian and its
  // image divide the walk into two sectors. Within each sector the
  // reflection reverses the steps. The centre is either an invariant
  // meridian or one triangle straddling the plane.
  let p: number = first.indexOf(partners[first[0]!]!);
  let q: number = second.indexOf(partners[second[0]!]!);
  if (p < 0 || q < 0 ||
      !first.every((v, k) => partners[v] === first[(p + m - k) % m]) ||
      !second.every((v, k) => partners[v] === second[(q + n - k) % n])) return undefined;
  if (p === 0 && 2 * q > n) p = m;
  else if (q === 0 && 2 * p > m) q = n;
  if (!hold(p, q)) return undefined;
  const centre = (a: number, b: number): boolean =>
    (a % 2 === 0 || b % 2 === 0) &&
    hold(Math.floor(a / 2), Math.floor(b / 2)) && hold(Math.ceil(a / 2), Math.ceil(b / 2));
  if (!centre(p, q) || !centre(p + m, q + n)) return undefined;
  const mid: number = p + q;
  for (let k: number = 0; k <= length; ++k) {
    const a: number = required[k]!;
    if (a < 0) continue;
    const b: number = k - a;
    if (!hold((k <= mid ? p : p + m) - a, (k <= mid ? q : q + n) - b)) return undefined;
  }
  const complete = (indices: number[]): void => {
    const sector = (begin: number, end: number): void => {
      for (let lo: number = begin, hi: number = end - 1; lo < hi; ++lo, --hi) {
        indices[3 * hi] = partners[indices[3 * lo]!]!;
        indices[3 * hi + 1] = partners[indices[3 * lo + 2]!]!;
        indices[3 * hi + 2] = partners[indices[3 * lo + 1]!]!;
      }
    };
    sector(0, mid);
    sector(mid, length);
  };
  return { allows, complete };
}
