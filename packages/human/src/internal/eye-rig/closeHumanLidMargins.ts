import type { IHumanLidSample } from "./IHumanLidSample";

/**
 * Find a common polyline for the posterior edges at a blink stop. A column's
 * anterior shelf can already touch while its posterior edges remain apart.
 * Pair mutual nearest neighbours in lateral position along the two paths and
 * project them onto their midpoint. The paths meet at the same two canthi.
 * Redistribute any intervening vertices along the common straight segment,
 * so a denser edge cannot cut across the chord of its coarser opposite.
 *
 * @param margins The two paths in lateral order at rest.
 * @param samples The posed samples about the globe.
 * @returns Height and lateral position for each posterior vertex in metres.
 */
export function closeHumanLidMargins(
  margins: readonly [readonly number[], readonly number[]],
  samples: ReadonlyMap<number, IHumanLidSample>,
): Map<number, [number, number]> {
  const [a, b] = margins;
  const result: Map<number, [number, number]> = new Map();
  const z = (v: number): number => samples.get(v)!.point[2];
  const y = (v: number): number => samples.get(v)!.point[1];
  let lastZ: number = z(a[0]!);
  let lastY: number = y(a[0]!);
  const end: number = z(a[a.length - 1]!);
  let previousA: number = 0;
  let previousB: number = 0;
  function join(i: number, j: number): void {
    const height: number = (y(a[i]!) + y(b[j]!)) / 2;
    const lateral: number = (z(a[i]!) + z(b[j]!)) / 2;
    for (const [arc, begin, finish] of [[a, previousA, i], [b, previousB, j]] as const)
      for (let k: number = begin + 1; k <= finish; ++k) {
        const t: number = (k - begin) / (finish - begin);
        result.set(arc[k]!, [
          (1 - t) * lastY + t * height,
          (1 - t) * lastZ + t * lateral,
        ]);
      }
    previousA = i;
    previousB = j;
    lastZ = lateral;
    lastY = height;
  }
  result.set(a[0]!, [lastY, lastZ]);
  let i: number = 1;
  let j: number = 1;
  while (i + 1 < a.length && j + 1 < b.length) {
    const za: number = z(a[i]!);
    const zb: number = z(b[j]!);
    const distance: number = Math.abs(za - zb);
    if (Math.abs(z(a[i + 1]!) - zb) < distance) ++i;
    else if (Math.abs(za - z(b[j + 1]!)) < distance) ++j;
    else {
      const lateral: number = (za + zb) / 2;
      if (lastZ < lateral && lateral < end) join(i, j);
      ++i;
      ++j;
    }
  }
  join(a.length - 1, b.length - 1);
  return result;
}
