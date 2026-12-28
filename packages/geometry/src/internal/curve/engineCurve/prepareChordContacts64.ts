import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieRefineContourInteractions64Ring } from "../../../geometry/curve/IAutoMovieRefineContourInteractions64Ring";

/**
 * Prepare the search for the first two chords of two rings that meet, while both rings are refined.
 *
 * Pairs are taken in the order of the first ring and then of the second. A pair that was found apart
 * stays so until one of its chords is split. So each chord of the first ring keeps how far
 * its comparison went, and a further search asks only for chords that came since. A chord that
 * nothing was asked of yet takes the chords of the other ring whose extent it overlaps.
 *
 * @param axes The two coordinates of the projection.
 * @param meets Whether two chords meet, given by the indices of their first points.
 */
export function prepareChordContacts64(
  a: IAutoMovieRefineContourInteractions64Ring,
  b: IAutoMovieRefineContourInteractions64Ring,
  axes: readonly number[],
  meets: (i: number, j: number) => boolean,
): {
  /** The first pair that meets, or undefined. */
  readonly next: () => readonly [number, number] | undefined;

  /**
   * Tell that the point at an index was replaced by several, which split the chord that it bounds.
   *
   * @param count Points in its place, the point itself among them.
   */
  readonly split: (
    ring: IAutoMovieRefineContourInteractions64Ring,
    at: number,
    count: number,
  ) => void;
} {
  /** Splits so far, by which the chords of the second ring tell their age. */
  let now: number = 0;
  const born: number[] = b.points.map((): number => 0);
  /** The age up to which a chord of the first ring is apart from every chord, or -1. */
  const apart: number[] = a.points.map((): number => -1);
  /** The chord whose comparison a contact ended, with the chords that it had passed. */
  let halted: { readonly row: number; readonly passed: boolean[] } | null = null;
  let extents: ReturnType<typeof extentsOf> | null = null;

  function extentsOf(): {
    readonly low: readonly number[];
    readonly high: readonly number[];
    readonly order: readonly number[];
    readonly reach: readonly number[];
  } {
    const spans: number[][] = b.points.map((_, j): number[] => span(b, j, axes[0]!));
    const order: number[] = spans.map((_, j): number => j).sort((p, q) =>
      spans[p]![0]! - spans[q]![0]!);
    let farthest: number = -Infinity;
    return {
      low: axes.map((axis) => b.points.reduce((least, p) => Math.min(least, p[axis]!), Infinity)),
      high: axes.map((axis) => b.points.reduce((most, p) => Math.max(most, p[axis]!), -Infinity)),
      order,
      // The farthest end of the chords up to one, which tells where a search back may stop.
      reach: order.map((j): number => {
        farthest = Math.max(farthest, spans[j]![1]!);
        return farthest;
      }),
    };
  }

  /** The chords of the second ring that a chord may meet, in their order. */
  function overlapped(i: number): number[] {
    extents ??= extentsOf();
    const { low, high, order, reach } = extents;
    const own: number[][] = axes.map((axis): number[] => span(a, i, axis));
    if (own.some(([from, to], k): boolean => to! < low[k]! || high[k]! < from!))
      return [];
    let count: number = 0;
    for (let step: number = 1 << Math.floor(Math.log2(order.length)); step > 0; step >>= 1)
      if (count + step <= order.length && span(b, order[count + step - 1]!, axes[0]!)[0]! <= own[0]![1]!)
        count += step;
    const found: number[] = [];
    for (let at: number = count - 1; at >= 0 && reach[at]! >= own[0]![0]!; --at)
      found.push(order[at]!);
    return found.sort((p, q): number => p - q);
  }

  return {
    next: () => {
      const since: Map<number, number[]> = new Map();
      /** The chords of the second ring that are younger than an age. */
      function younger(age: number): number[] {
        let found: number[] | undefined = since.get(age);
        if (found === undefined) {
          found = born.flatMap((birth, j): number[] => birth > age ? [j] : []);
          since.set(age, found);
        }
        return found;
      }
      for (let i: number = 0; i < a.points.length; ++i) {
        const age: number = apart[i]!;
        if (age === now) continue;
        const passed: boolean[] | undefined = halted?.row === i ? halted.passed : undefined;
        for (const j of age < 0 ? overlapped(i) : younger(age)) {
          if (passed?.[j]) continue;
          if (!meets(i, j)) continue;
          halted = {
            row: i,
            passed: born.map((birth, k): boolean =>
              k < j || (age >= 0 && birth <= age) || passed?.[k] === true),
          };
          return [i, j];
        }
        apart[i] = now;
        if (passed) halted = null;
      }
      return undefined;
    },
    split: (ring, at, count): void => {
      ++now;
      // The point begins its chord in a ring that winds forward, and ends it in the other.
      const chord: number = ring.winding > 0 ? at : at - 1;
      function put<Value>(values: Value[], value: Value): void {
        const fresh: Value[] = Array.from({ length: count }, (): Value => value);
        if (chord >= 0) values.splice(chord, 1, ...fresh);
        else {
          values[values.length - 1] = value;
          values.unshift(...fresh.slice(1));
        }
      }
      if (ring === a) {
        put(apart, -1);
        halted = null;
      }
      if (ring === b) {
        put(born, now);
        if (halted) put(halted.passed, false);
        extents = null;
      }
    },
  };
}

/** The extent of a chord along one coordinate. */
function span(
  ring: IAutoMovieRefineContourInteractions64Ring,
  index: number,
  axis: number,
): [number, number] {
  const from: number = ring.points[index]![axis]!;
  const to: number = (ring.points[(index + 1) % ring.points.length] as AutoMovieVector3Tuple)[axis]!;
  return from < to ? [from, to] : [to, from];
}
