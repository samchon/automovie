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
  const axis0: number = axes[0]!;
  const axis1: number = axes[1]!;
  /** Splits so far, by which the chords of the second ring tell their age. */
  let now: number = 0;
  const born: number[] = new Array<number>(b.points.length).fill(0);
  /** The age up to which a chord of the first ring is apart from every chord, or -1. */
  const apart: number[] = new Array<number>(a.points.length).fill(-1);
  /** The chord whose comparison a contact ended, with the chords that it had passed. */
  let halted: { readonly row: number; readonly passed: boolean[] } | null = null;
  let extents: ReturnType<typeof extentsOf> | null = null;

  function extentsOf(): {
    readonly low0: number;
    readonly high0: number;
    readonly low1: number;
    readonly high1: number;
    readonly order: Int32Array;
    readonly sortedLow0: Float64Array;
    readonly reach0: Float64Array;
    readonly span1Low: Float64Array;
    readonly span1High: Float64Array;
  } {
    const pts = b.points;
    const len: number = pts.length;
    // Read each point of ring B once to populate flat chord extents and ring bounds.
    const x0: Float64Array = new Float64Array(len);
    const x1: Float64Array = new Float64Array(len);
    let low0: number = Infinity;
    let high0: number = -Infinity;
    let low1: number = Infinity;
    let high1: number = -Infinity;
    for (let j: number = 0; j < len; ++j) {
      const p = pts[j]!;
      const c0: number = p[axis0]!;
      const c1: number = p[axis1]!;
      x0[j] = c0;
      x1[j] = c1;
      if (c0 < low0) low0 = c0;
      if (c0 > high0) high0 = c0;
      if (c1 < low1) low1 = c1;
      if (c1 > high1) high1 = c1;
    }
    const span0Low: Float64Array = new Float64Array(len);
    const span0High: Float64Array = new Float64Array(len);
    const span1Low: Float64Array = new Float64Array(len);
    const span1High: Float64Array = new Float64Array(len);
    const orderList: number[] = new Array<number>(len);
    for (let j: number = 0; j < len; ++j) {
      const next: number = j + 1 === len ? 0 : j + 1;
      const a0: number = x0[j]!,
        b0: number = x0[next]!;
      span0Low[j] = a0 < b0 ? a0 : b0;
      span0High[j] = a0 < b0 ? b0 : a0;
      const a1: number = x1[j]!,
        b1: number = x1[next]!;
      span1Low[j] = a1 < b1 ? a1 : b1;
      span1High[j] = a1 < b1 ? b1 : a1;
      orderList[j] = j;
    }
    orderList.sort((p: number, q: number): number => span0Low[p]! - span0Low[q]!);
    const order: Int32Array = new Int32Array(len);
    const sortedLow0: Float64Array = new Float64Array(len);
    const reach0: Float64Array = new Float64Array(len);
    let farthest: number = -Infinity;
    for (let k: number = 0; k < len; ++k) {
      const j: number = orderList[k]!;
      order[k] = j;
      sortedLow0[k] = span0Low[j]!;
      const hi: number = span0High[j]!;
      if (hi > farthest) farthest = hi;
      reach0[k] = farthest;
    }
    return {
      low0,
      high0,
      low1,
      high1,
      order,
      sortedLow0,
      reach0,
      span1Low,
      span1High,
    };
  }

  /** The chords of the second ring that a chord may meet, in their order. */
  function overlapped(i: number): number[] {
    extents ??= extentsOf();
    const {
      low0,
      high0,
      low1,
      high1,
      order,
      sortedLow0,
      reach0,
      span1Low,
      span1High,
    } = extents;
    const pts = a.points;
    const p = pts[i]!;
    const q = pts[i + 1 === pts.length ? 0 : i + 1]!;
    const p0: number = p[axis0]!,
      q0: number = q[axis0]!;
    const from0: number = p0 < q0 ? p0 : q0;
    const to0: number = p0 < q0 ? q0 : p0;
    if (to0 < low0 || high0 < from0) return [];
    const p1: number = p[axis1]!,
      q1: number = q[axis1]!;
    const from1: number = p1 < q1 ? p1 : q1;
    const to1: number = p1 < q1 ? q1 : p1;
    if (to1 < low1 || high1 < from1) return [];
    const len: number = order.length;
    if (len === 0) return [];
    let lo: number = 0;
    let hi: number = len;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (sortedLow0[mid]! <= to0) lo = mid + 1;
      else hi = mid;
    }
    const found: number[] = [];
    for (let at: number = lo - 1; at >= 0 && reach0[at]! >= from0; --at) {
      const j: number = order[at]!;
      if (span1High[j]! >= from1 && span1Low[j]! <= to1) found.push(j);
    }
    if (found.length > 1) found.sort((x: number, y: number): number => x - y);
    return found;
  }

  return {
    next: () => {
      const since: Map<number, number[]> = new Map();
      /** The chords of the second ring that are younger than an age. */
      function younger(age: number): number[] {
        let found: number[] | undefined = since.get(age);
        if (found === undefined) {
          found = [];
          for (let j: number = 0; j < born.length; ++j)
            if (born[j]! > age) found.push(j);
          since.set(age, found);
        }
        return found;
      }
      const aLen: number = a.points.length;
      for (let i: number = 0; i < aLen; ++i) {
        const age: number = apart[i]!;
        if (age === now) continue;
        const passed: boolean[] | undefined =
          halted?.row === i ? halted.passed : undefined;
        const candidates: number[] = age < 0 ? overlapped(i) : younger(age);
        for (let ci: number = 0; ci < candidates.length; ++ci) {
          const j: number = candidates[ci]!;
          if (passed?.[j]) continue;
          if (!meets(i, j)) continue;
          const nextPassed: boolean[] = new Array<boolean>(born.length);
          for (let k: number = 0; k < born.length; ++k)
            nextPassed[k] =
              k < j || (age >= 0 && born[k]! <= age) || passed?.[k] === true;
          halted = { row: i, passed: nextPassed };
          return [i, j];
        }
        apart[i] = now;
        if (passed !== undefined) halted = null;
      }
      return undefined;
    },
    split: (ring, at, count): void => {
      ++now;
      // The point begins its chord in a ring that winds forward, and ends it in the other.
      const chord: number = ring.winding > 0 ? at : at - 1;
      function put<Value>(values: Value[], value: Value): void {
        const fresh: Value[] = new Array<Value>(count).fill(value);
        if (chord >= 0) values.splice(chord, 1, ...fresh);
        else {
          values[values.length - 1] = value;
          if (count > 1) values.unshift(...fresh.slice(1));
        }
      }
      if (ring === a) {
        put(apart, -1);
        halted = null;
      }
      if (ring === b) {
        put(born, now);
        if (halted !== null) put(halted.passed, false);
        extents = null;
      }
    },
  };
}
