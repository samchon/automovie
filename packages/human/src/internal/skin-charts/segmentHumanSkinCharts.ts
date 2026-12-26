import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSkinCharts } from "./IHumanSkinCharts";
import type { IHumanSkinFacets } from "./IHumanSkinFacets";
import { crossesHumanSkinBoundary } from "./crossesHumanSkinBoundary";
import { fitHumanSkinPlane } from "./fitHumanSkinPlane";
import { prepareHumanSkinFacets } from "./prepareHumanSkinFacets";

/**
 * Partition a rest surface into charts that an orthogonal projection lays flat
 * without folds or overlaps.
 *
 * Charts are seeded one by
 * one from the largest free region, re-grown together in cost order from their
 * most central facets, completed over any hole, then merged.
 *
 * Differences from the original, none of which relaxes a check:
 *
 * - The original moves coplanar regions as units. Skin has none, so a unit is
 *   a facet, whose normal deviation stays below the smallest cost weight.
 *   Deviation and fit read the facet's mean normal, validity every triangle.
 * - The seam metrics are absent: physical vertices weld every seam, and a
 *   `groups` boundary is a surface boundary, as a material change is upstream.
 * - A chart is refused when any triangle turns past the growth limit, not only
 *   when one flips. Growth moves the fitted normal, and this keeps every
 *   texel's stretch within the limit at which the triangle was admitted.
 * - The bitangent follows the final normal, so no chart is mirrored.
 *
 * Triangles without area take the chart of a neighbour. Such a triangle draws
 * nothing, and a chart of its own would waste atlas space.
 *
 * @reference [xatlas](https://github.com/jpcy/xatlas): its clustered charts, ported with
 *   their default weights, cost limit and single iteration (derived from thekla_atlas)
 *
 * @param positions Flat rest positions, metres.
 * @param corners Triangle vertex indices, three per triangle.
 * @param physical Dense physical identity per vertex.
 * @param groups Group per triangle. Charts never span two groups.
 */
export function segmentHumanSkinCharts(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  physical: ArrayLike<number>,
  groups: ArrayLike<number>,
): IHumanSkinCharts {
  const facets: IHumanSkinFacets = prepareHumanSkinFacets(
    positions,
    corners,
    physical,
    groups,
  );
  const { count, offsets, triangles, area, normals, centroids, opposite, lengths, facet, faces }: IHumanSkinFacets = facets;
  const owner: Int32Array = new Int32Array(count).fill(-1);
  const edgeIndex: Int32Array = new Int32Array(corners.length).fill(-1);
  const trialMoments: Float64Array = new Float64Array(10);
  const seenStamp: Int32Array = new Int32Array(count);
  let stampId: number = 0;
  let charts: (IChart | null)[] = [];
  let left: number = count;

  // The largest free facet seeds next, as `createChart` scans for it.
  const bySize: Int32Array = Int32Array.from({ length: count }, (
    _: unknown,
    i: number,
  ): number => i)
    .sort((a: number, b: number): number => area[b]! - area[a]! || a - b);
  let nextSeed: number = 0;

  /** Least cosine between an axis and the triangles of some facets, or one that is less already. */
  function facing(some: readonly number[], axis: readonly number[], least: number): number {
    for (const f of some)
      for (let i: number = offsets[f]!; i < offsets[f + 1]!; ++i) least = Math.min(least, dot(faces, 3 * triangles[i]!, axis));
    return least;
  }

  function admissible(
    chart: IChart,
    plane: readonly number[],
    added: number,
  ): boolean {
    // Widest angle between any triangle and the axis `chart.axis`.
    const axis: readonly number[] = chart.axis;
    const bound: number = Math.max(chart.reach, angleOf(facing([added], axis, 1)));
    if (bound + angleOf(dot(plane, 6, axis)) < GROWTH_ANGLE) {
      chart.reach = bound;
      return true;
    }
    // The bound is inconclusive, so measure every triangle and restart it.
    const normal: readonly number[] = plane.slice(6, 9);
    const reach: number = angleOf(facing([added], normal, facing(chart.facets, normal, 1)));
    if (reach >= GROWTH_ANGLE) return false;
    chart.axis = normal;
    chart.reach = reach;
    return true;
  }

  /**
   * Apply `added` to `chart.boundary` in place using O(1) swap-remove on
   * interior-becoming edges, returning the removed edges and pushed count so
   * a rejected trial can roll back without allocating a full boundary copy.
   */
  function applyBoundary(
    chart: IChart,
    added: number,
  ): { readonly removed: number[]; readonly pushed: number } {
    const boundary: number[] = chart.boundary;
    const removed: number[] = [];
    let pushed: number = 0;
    const chartId: number = chart.id;
    for (let i: number = offsets[added]!; i < offsets[added + 1]!; ++i) {
      const base: number = 3 * triangles[i]!;
      for (let k: number = 0; k < 3; ++k) {
        const edge: number = base + k;
        const pair: number = opposite[edge]!;
        const other: number = pair < 0 ? -1 : facet[(pair / 3) | 0]!;
        if (other === added) continue;
        if (other >= 0 && owner[other] === chartId) {
          const pos: number = edgeIndex[pair]!;
          if (pos >= 0) {
            const last: number = boundary.pop()!;
            if (pos < boundary.length) {
              boundary[pos] = last;
              edgeIndex[last] = pos;
            }
            edgeIndex[pair] = -1;
            removed.push(pair);
          }
        } else {
          edgeIndex[edge] = boundary.length;
          boundary.push(edge);
          ++pushed;
        }
      }
    }
    return { removed, pushed };
  }

  function undoBoundary(
    chart: IChart,
    delta: { readonly removed: number[]; readonly pushed: number },
  ): void {
    const boundary: number[] = chart.boundary;
    for (let i: number = 0; i < delta.pushed; ++i) {
      const edge: number = boundary.pop()!;
      edgeIndex[edge] = -1;
    }
    for (let i: number = delta.removed.length - 1; i >= 0; --i) {
      const edge: number = delta.removed[i]!;
      edgeIndex[edge] = boundary.length;
      boundary.push(edge);
    }
  }

  function deviation(chart: IChart, f: number): number {
    return Math.min(
      1,
      1 - (normals[3 * f]! * chart.plane[6]! + normals[3 * f + 1]! * chart.plane[7]! +
        normals[3 * f + 2]! * chart.plane[8]!),
    );
  }

  function cost(chart: IChart, f: number): number {
    const bend: number = deviation(chart, f);
    if (bend >= NORMAL_LIMIT) return Infinity;
    let inner: number = 0;
    let outer: number = 0;
    const chartId: number = chart.id;
    for (let i: number = offsets[f]!; i < offsets[f + 1]!; ++i) {
      const base: number = 3 * triangles[i]!;
      for (let k: number = 0; k < 3; ++k) {
        const edge: number = base + k;
        const pair: number = opposite[edge]!;
        const other: number = pair < 0 ? -1 : facet[(pair / 3) | 0]!;
        if (other === f) continue;
        if (other >= 0 && owner[other] === chartId) inner += lengths[edge]!;
        else outer += lengths[edge]!;
      }
    }
    const boundary: number = Math.max(0, chart.length + outer - inner);
    const before: number = (chart.length * chart.length) / chart.area;
    const after: number = (boundary * boundary) / (chart.area + area[f]!);
    return (
      NORMAL_WEIGHT * bend +
      ROUNDNESS_WEIGHT * (after > 0 ? 1 - before / after : 0) +
      STRAIGHTNESS_WEIGHT * Math.min(0, (outer - inner) / (outer + inner))
    );
  }

  function add(chart: IChart, f: number): boolean {
    for (let k: number = 0; k < 10; ++k)
      trialMoments[k] = chart.moments[k]! + facets.moments[10 * f + k]!;
    let plane: number[];
    if (chart.facets.length === 0) {
      plane =
        frame([normals[3 * f]!, normals[3 * f + 1]!, normals[3 * f + 2]!]);
      chart.axis = plane.slice(6, 9);
      chart.reach = angleOf(facing([f], chart.axis, 1));
      applyBoundary(chart, f);
    } else {
      const normal: number[] | null = fitHumanSkinPlane(
        trialMoments,
        normals.subarray(3 * f, 3 * f + 3),
      );
      if (normal === null) return false;
      plane = frame(normal);
      if (!admissible(chart, plane, f)) return false;
      const delta = applyBoundary(chart, f);
      if (
        crossesHumanSkinBoundary(positions, corners, physical, chart.boundary, plane)
      ) {
        undoBoundary(chart, delta);
        return false;
      }
    }
    let inner: number = 0;
    let outer: number = 0;
    const chartId: number = chart.id;
    for (let i: number = offsets[f]!; i < offsets[f + 1]!; ++i) {
      const base: number = 3 * triangles[i]!;
      for (let k: number = 0; k < 3; ++k) {
        const edge: number = base + k;
        const pair: number = opposite[edge]!;
        const other: number = pair < 0 ? -1 : facet[(pair / 3) | 0]!;
        if (other === f) continue;
        if (other >= 0 && owner[other] === chartId) inner += lengths[edge]!;
        else outer += lengths[edge]!;
      }
    }
    chart.length = Math.max(0, chart.length + outer - inner);
    chart.area += area[f]!;
    chart.plane = plane;
    chart.moments.set(trialMoments);
    for (let k: number = 0; k < 3; ++k)
      chart.centroid[k]! +=
        centroids[3 * f +
        k]! * (offsets[f +
        1]! -
        offsets[f]!);
    chart.triangles += offsets[f + 1]! - offsets[f]!;
    chart.facets.push(f);
    owner[f] = chart.id;
    --left;
    refresh(chart);
    return true;
  }

  function refresh(chart: IChart): void {
    const stamp: number = ++stampId;
    chart.costs.length = 0;
    chart.options.length = 0;
    chart.best = -1;
    for (const edge of chart.boundary) {
      const pair: number = opposite[edge]!;
      if (pair < 0) continue;
      const other: number = facet[(pair / 3) | 0]!;
      if (
        owner[other] !== -1 ||
        chart.refused.has(other) ||
        seenStamp[other] === stamp
      )
        continue;
      seenStamp[other] = stamp;
      const value: number = cost(chart, other);
      if (value === Infinity) continue;
      chart.costs.push(value);
      chart.options.push(other);
      if (before(chart, chart.costs.length - 1, chart.best)) chart.best = chart.costs.length - 1;
    }
  }

  /** Whether one candidate goes before another: the cheaper one, and of equal ones the smaller facet. */
  function before({ costs, options }: IChart, a: number, b: number): boolean {
    return b < 0 || costs[a]! < costs[b]! || (costs[a] === costs[b] && options[a]! < options[b]!);
  }

  /** Cost of the cheapest candidate that no chart has taken. The accepted face changes them all, so they are never sorted. */
  function cheapest(chart: IChart): number {
    const { costs, options }: IChart = chart;
    if (chart.best < 0 || owner[options[chart.best]!] !== -1) {
      chart.best = -1;
      for (let i: number = costs.length - 1; i >= 0; --i)
        if (owner[options[i]!] !== -1) drop(chart, i);
      for (let i: number = 0; i < costs.length; ++i) if (before(chart, i, chart.best)) chart.best = i;
    }
    return chart.best < 0 ? Infinity : costs[chart.best]!;
  }

  function drop({ costs, options }: IChart, i: number): void {
    const [cost, option]: [number, number] = [costs.pop()!, options.pop()!];
    if (i === costs.length) return;
    costs[i] = cost;
    options[i] = option;
  }

  /** Take the candidate that `cheapest` has found. */
  function take(chart: IChart): number {
    const f: number = chart.options[chart.best]!;
    drop(chart, chart.best);
    chart.best = -1;
    return f;
  }

  function create(limit: number): void {
    while (owner[bySize[nextSeed]!] !== -1) ++nextSeed;
    const chart: IChart = empty(charts.length, bySize[nextSeed]!);
    charts.push(chart);
    add(chart, chart.seed);
    while (cheapest(chart) <= limit) {
      const f: number = take(chart);
      if (!add(chart, f)) chart.refused.add(f);
    }
  }

  function grow(): void {
    const heapCost: number[] = [];
    const heapChart: IChart[] = [];
    const less = (a: number, b: number): boolean => {
      const ca: number = heapCost[a]!;
      const cb: number = heapCost[b]!;
      return ca < cb || (ca === cb && heapChart[a]!.id < heapChart[b]!.id);
    };
    const push = (entryCost: number, chart: IChart): void => {
      let i: number = heapCost.length;
      heapCost.push(entryCost);
      heapChart.push(chart);
      while (i > 0) {
        const parent: number = (i - 1) >> 1;
        if (!less(i, parent)) break;
        const tc: number = heapCost[parent]!;
        const th: IChart = heapChart[parent]!;
        heapCost[parent] = heapCost[i]!;
        heapChart[parent] = heapChart[i]!;
        heapCost[i] = tc;
        heapChart[i] = th;
        i = parent;
      }
    };
    const pop = (): [number, IChart] => {
      const topCost: number = heapCost[0]!;
      const topChart: IChart = heapChart[0]!;
      const lastCost: number = heapCost.pop()!;
      const lastChart: IChart = heapChart.pop()!;
      const n: number = heapCost.length;
      if (n > 0) {
        heapCost[0] = lastCost;
        heapChart[0] = lastChart;
        let i: number = 0;
        for (;;) {
          const leftChild: number = 2 * i + 1;
          if (leftChild >= n) break;
          const rightChild: number = leftChild + 1;
          const smallest: number =
            rightChild < n && less(rightChild, leftChild) ? rightChild : leftChild;
          if (!less(smallest, i)) break;
          const tc: number = heapCost[smallest]!;
          const th: IChart = heapChart[smallest]!;
          heapCost[smallest] = heapCost[i]!;
          heapChart[smallest] = heapChart[i]!;
          heapCost[i] = tc;
          heapChart[i] = th;
          i = smallest;
        }
      }
      return [topCost, topChart];
    };

    for (const chart of charts as IChart[]) {
      const nextCost: number = cheapest(chart);
      if (nextCost <= MAX_COST) push(nextCost, chart);
    }
    while (left > 0 && heapCost.length > 0) {
      const [entryCost, best] = pop();
      const current: number = cheapest(best);
      if (current > MAX_COST) continue;
      if (current > entryCost) {
        push(current, best);
        continue;
      }
      const f: number = take(best);
      if (!add(best, f)) best.refused.add(f);
      const nextCost: number = cheapest(best);
      if (nextCost <= MAX_COST) push(nextCost, best);
    }
  }

  /** The most central of the ten facets that fit the chart's plane best. */
  function centre(chart: IChart): number {
    const fits: [number, number][] = chart.facets.map(
      (f: number): [number, number] => [deviation(chart, f), f],
    );
    fits.sort(
      (a: [number, number], b: [number, number]): number => a[0] - b[0] || a[1] - b[1],
    );
    let best: number = chart.seed;
    let nearest: number = Infinity;
    for (const [, f] of fits.slice(0, 10)) {
      const distance: number = AutoMovieGeometryMath.hypot(
        centroids[3 * f]! - chart.centroid[0]! / chart.triangles,
        centroids[3 * f + 1]! - chart.centroid[1]! / chart.triangles,
        centroids[3 * f + 2]! - chart.centroid[2]! / chart.triangles,
      );
      if (distance < nearest) {
        nearest = distance;
        best = f;
      }
    }
    return best;
  }

  function merge(): void {
    // A refused pair stays refused until one of the two charts changes.
    // A max-heap worklist by chart id visits dirty charts in descending id
    // order while skipping charts whose own state and neighbours did not change.
    const refused: Set<string> = new Set();
    const version: number[] = charts.map((): number => 0);
    const inQueue: Uint8Array = new Uint8Array(charts.length);
    const queue: number[] = [];
    const enqueue = (id: number): void => {
      if (charts[id] === null || inQueue[id] === 1) return;
      inQueue[id] = 1;
      let i: number = queue.length;
      queue.push(id);
      while (i > 0) {
        const parent: number = (i - 1) >> 1;
        if (queue[parent]! >= queue[i]!) break;
        const swap: number = queue[parent]!;
        queue[parent] = queue[i]!;
        queue[i] = swap;
        i = parent;
      }
    };
    const dequeue = (): number => {
      const top: number = queue[0]!;
      const last: number = queue.pop()!;
      const n: number = queue.length;
      if (n > 0) {
        queue[0] = last;
        let i: number = 0;
        for (;;) {
          const leftChild: number = 2 * i + 1;
          if (leftChild >= n) break;
          const rightChild: number = leftChild + 1;
          const largest: number =
            rightChild < n && queue[rightChild]! > queue[leftChild]! ? rightChild : leftChild;
          if (queue[i]! >= queue[largest]!) break;
          const swap: number = queue[largest]!;
          queue[largest] = queue[i]!;
          queue[i] = swap;
          i = largest;
        }
      }
      inQueue[top] = 0;
      return top;
    };
    for (let c: number = charts.length - 1; c >= 0; --c) enqueue(c);
    while (queue.length > 0) {
      const c: number = dequeue();
      const chart: IChart | null = charts[c]!;
      if (chart === null) continue;
      const shared: Map<number, [length: number, edges: number]> = new Map();
      let external: number = 0;
      for (const edge of chart.boundary) {
        const pair: number = opposite[edge]!;
        if (pair < 0) {
          external += lengths[edge]!;
          continue;
        }
        const id: number = owner[facet[(pair / 3) | 0]!]!;
        const entry: [number, number] | undefined = shared.get(id);
        if (entry === undefined) shared.set(id, [lengths[edge]!, 1]);
        else {
          entry[0] += lengths[edge]!;
          ++entry[1];
        }
      }
      for (
        const cc of
        [...shared.keys()].sort((a: number, b: number): number => b - a)
      ) {
        const other: IChart | null = charts[cc]!;
        if (other === null) continue;
        const [length, edges]: [number, number] = shared.get(cc)!;
        const facing: number = chart.plane[6]! * other.plane[6]! +
          chart.plane[7]! * other.plane[7]! + chart.plane[8]! * other.plane[8]!;
        if (length <= 0 || facing < MERGE_FACING) continue;
        const wanted: boolean =
          (chart.triangles > 1 &&
            other.triangles === 1 &&
            other.area <= chart.area * 0.1) ||
          (other.triangles === 2 && edges >= 2) ||
          Math.abs(length - other.length) <= 1e-4 * other.length ||
          length > 0.2 * Math.max(0, chart.length - external) ||
          length > 0.75 * other.length;
        const key: string = `${c}:${version[c]}:${cc}:${version[cc]}`;
        if (!wanted || refused.has(key)) continue;
        if (!absorb(chart, other, length)) {
          refused.add(key);
          continue;
        }
        charts[cc] = null;
        ++version[c]!;
        enqueue(c);
        for (const edge of chart.boundary) {
          const pair: number = opposite[edge]!;
          if (pair >= 0) enqueue(owner[facet[(pair / 3) | 0]!]!);
        }
        break;
      }
    }
  }

  function absorb(chart: IChart, other: IChart, shared: number): boolean {
    for (let k: number = 0; k < 10; ++k)
      trialMoments[k] = chart.moments[k]! + other.moments[k]!;
    const first: number = chart.facets[0]!;
    const normal: number[] | null = fitHumanSkinPlane(
      trialMoments,
      normals.subarray(3 * first, 3 * first + 3),
    );
    if (normal === null) return false;
    const plane: number[] = frame(normal);
    const reach: number = angleOf(facing(other.facets, normal, facing(chart.facets, normal, 1)));
    if (reach >= GROWTH_ANGLE) return false;
    const boundary: number[] = [...chart.boundary, ...other.boundary].filter(
      (edge: number): boolean => {
        const pair: number = opposite[edge]!;
        if (pair < 0) return true;
        const id: number = owner[facet[(pair / 3) | 0]!]!;
        return id !== chart.id && id !== other.id;
      },
    );
    if (crossesHumanSkinBoundary(positions, corners, physical, boundary, plane))
      return false;
    for (const f of other.facets) owner[f] = chart.id;
    chart.facets.push(...other.facets);
    chart.moments.set(trialMoments);
    chart.plane = plane;
    chart.axis = normal;
    chart.reach = reach;
    chart.boundary = boundary;
    chart.area += other.area;
    chart.length += other.length - shared;
    chart.triangles += other.triangles;
    return true;
  }

  while (left > 0) create(0.5 * MAX_COST);
  const seeds: number[] = (charts as IChart[]).map(centre);
  owner.fill(-1);
  edgeIndex.fill(-1);
  left = count;
  nextSeed = 0;
  charts = [];
  for (const [id, seed] of seeds.entries()) {
    const chart: IChart = empty(id, seed);
    charts.push(chart);
    add(chart, seed);
  }
  // A chart seeded early listed the later seeds as candidates; growth skips them.
  grow();
  while (left > 0) create(0.5 * MAX_COST);
  merge();

  const kept: IChart[] = charts.filter(
    (chart: IChart | null): chart is IChart => chart !== null,
  );
  const compact: Int32Array = new Int32Array(charts.length).fill(-1);
  kept.forEach((chart: IChart, i: number): void => {
    compact[chart.id] = i;
  });
  const chart: Int32Array = Int32Array.from(facet, (f: number): number =>
    f < 0 ? -1 : compact[owner[f]!]!,
  );
  return {
    count: kept.length,
    chart: adopt(chart, corners, physical),
    frames: Float64Array.from(
      kept.flatMap((entry: IChart): readonly number[] => entry.plane),
    ),
  };
}

/** One growing chart. Moments and centroid are sums over its triangles. */
interface IChart {
  readonly id: number;
  seed: number;
  readonly facets: number[];
  plane: readonly number[];
  axis: readonly number[];
  reach: number;
  area: number;
  length: number;
  triangles: number;
  readonly centroid: [number, number, number];
  readonly moments: Float64Array;
  boundary: number[];
  /** Cost and facet of every candidate, in no order. */
  readonly costs: number[];
  readonly options: number[];
  /** The cheapest of them, or -1 where it has to be found. */
  best: number;
  readonly refused: Set<number>;
}

/** Weight of a deviation of the normal, `normalDeviationWeight`. */
const NORMAL_WEIGHT: number = 2;

/** Weight of the roundness, `roundnessWeight`. */
const ROUNDNESS_WEIGHT: number = 0.01;

/** Weight of the straightness, `straightnessWeight`. */
const STRAIGHTNESS_WEIGHT: number = 6;

/** Largest cost of a face, `maxCost`. */
const MAX_COST: number = 2;

/** Normal deviation at which a face is never a candidate. */
const NORMAL_LIMIT: number = 0.707;

/** The angle between a triangle and its chart at {@link NORMAL_LIMIT}. */
const GROWTH_ANGLE: number = AutoMovieGeometryMath.acos(1 - NORMAL_LIMIT);

/** Least agreement of the normals of merged charts, `XA_MERGE_CHARTS_MIN_NORMAL_DEVIATION`. */
const MERGE_FACING: number = 0.5;

function empty(id: number, seed: number): IChart {
  return {
    id,
    seed,
    facets: [],
    plane: [],
    axis: [],
    reach: 0,
    area: 0,
    length: 0,
    triangles: 0,
    centroid: [0, 0, 0],
    moments: new Float64Array(10),
    boundary: [],
    costs: [],
    options: [],
    best: -1,
    refused: new Set(),
  };
}

/** Cosine between the unit vectors `a[at..]` and `b`. */
function dot(a: ArrayLike<number>, at: number, b: ArrayLike<number>): number {
  return a[at]! * b[0]! + a[at + 1]! * b[1]! + a[at + 2]! * b[2]!;
}

function angleOf(cosine: number): number {
  return AutoMovieGeometryMath.acos(Math.max(-1, Math.min(1, cosine)));
}

/** Tangent and bitangent of a normal, then the normal. */
function frame(n: readonly number[]): number[] {
  const n0: number = n[0]!;
  const n1: number = n[1]!;
  const n2: number = n[2]!;
  const x: number = Math.abs(n0);
  const y: number = Math.abs(n1);
  const z: number = Math.abs(n2);
  let t0: number;
  let t1: number;
  let t2: number;
  if (x < y && x < z) {
    t0 = 1 - n0 * n0;
    t1 = -n1 * n0;
    t2 = -n2 * n0;
  } else if (y < z) {
    t0 = -n0 * n1;
    t1 = 1 - n1 * n1;
    t2 = -n2 * n1;
  } else {
    t0 = -n0 * n2;
    t1 = -n1 * n2;
    t2 = 1 - n2 * n2;
  }
  const length: number = Math.sqrt(t0 * t0 + t1 * t1 + t2 * t2);
  t0 /= length;
  t1 /= length;
  t2 /= length;
  return [
    t0,
    t1,
    t2,
    n1 * t2 - n2 * t1,
    n2 * t0 - n0 * t2,
    n0 * t1 - n1 * t0,
    n0,
    n1,
    n2,
  ];
}

/** Give every triangle without a chart the chart of a triangle it touches. */
function adopt(
  chart: Int32Array,
  corners: ArrayLike<number>,
  physical: ArrayLike<number>,
): Int32Array {
  const touching: Map<number, number> = new Map();
  let open: number[] = [];
  for (let t: number = 0; t < chart.length; ++t)
    if (chart[t]! < 0) open.push(t);
    else
      for (let k: number = 0; k < 3; ++k) {
        const id: number = physical[corners[3 * t + k]!]!;
        if (!touching.has(id)) touching.set(id, chart[t]!);
      }
  while (open.length !== 0) {
    const rest: number[] = [];
    for (let i: number = 0; i < open.length; ++i) {
      const t: number = open[i]!;
      const id0: number = physical[corners[3 * t]!]!;
      const id1: number = physical[corners[3 * t + 1]!]!;
      const id2: number = physical[corners[3 * t + 2]!]!;
      const adopted: number | undefined =
        touching.get(id0) ?? touching.get(id1) ?? touching.get(id2);
      if (adopted === undefined) rest.push(t);
      else {
        chart[t] = adopted;
        if (!touching.has(id0)) touching.set(id0, adopted);
        if (!touching.has(id1)) touching.set(id1, adopted);
        if (!touching.has(id2)) touching.set(id2, adopted);
      }
    }
    if (rest.length === open.length)
      throw new Error("A surface without area cannot carry skin charts.");
    open = rest;
  }
  return chart;
}
