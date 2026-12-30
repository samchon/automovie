import type { IHumanJoinStrip } from "./IHumanJoinStrip";

/**
 * Tile the annulus between two exposed rings of unequal resolution.
 *
 * A step in the parameter grid uses exactly one boundary edge. Minimize
 * the total squared length of the transverse edges, omitting any step
 * that faces into the solid or reuses an edge outside the strip. The
 * shared first meridian fixes the phase. A complete turn along just one
 * side would repeat a physical edge and is inadmissible.
 */
export function triangulateHumanStrip(
  strip: IHumanJoinStrip,
  outward: (a: number, b: number, c: number) => boolean,
  permitted: (a: number, b: number) => boolean,
  squared: (a: number, b: number) => number,
): number[] | undefined {
  const { first, second } = strip;
  const m: number = first.length;
  const n: number = second.length;
  const width: number = n + 1;
  const cost: Float64Array = new Float64Array(width).fill(Infinity);
  const from: Uint8Array = new Uint8Array((m + 1) * width);
  cost[0] = 0;
  for (let i: number = 0; i <= m; ++i) {
    const a: number = first[i % m]!;
    for (let j: number = 0; j <= n; ++j) {
      if (!i && !j) continue;
      const b: number = second[j % n]!;
      const k: number = i * width + j;
      const previous: number = cost[j]!;
      cost[j] = Infinity;
      if ((i === m && j === 0) || (i === 0 && j === n) || !permitted(a, b)) continue;
      if (i > 0 && previous < Infinity && outward(first[i - 1]!, a, b)) {
        from[k] = 1;
        cost[j] = previous;
      }
      if (j > 0 && cost[j - 1]! < cost[j]! && outward(a, b, second[j - 1]!)) {
        from[k] = 2;
        cost[j] = cost[j - 1]!;
      }
      if (from[k]) cost[j]! += squared(a, b);
    }
  }
  if (cost[n] === Infinity) return undefined;
  const result: number[] = new Array<number>(3 * (m + n));
  const seamA: Set<number> = new Set();
  const seamB: Set<number> = new Set();
  let i: number = m;
  let j: number = n;
  while (i || j) {
    const a: number = first[i % m]!;
    const b: number = second[j % n]!;
    if (i === m) seamA.add(j);
    if (j === n) seamB.add(i);
    if ((!i && seamA.has(j)) || (!j && seamB.has(i))) return undefined;
    const index: number = 3 * (i + j - 1);
    const step: number = from[i * width + j]!;
    if (step === 1) {
      result[index] = first[--i]!;
      result[index + 1] = a;
      result[index + 2] = b;
    } else {
      result[index] = a;
      result[index + 1] = b;
      result[index + 2] = second[--j]!;
    }
  }
  return result;
}
