import type { IChartPoint } from "./IChartPoint";
import type { IChartRegion } from "./IChartRegion";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";
import { chartPhase } from "./chartPhase";
import { prepareNearestSurfacePoint } from "./prepareNearestSurfacePoint";

/** Copy the chart once and unwrap each region at its first use. */
export function prepareChartRegions(
  chart: { coordinates: ArrayLike<number>; indices: ArrayLike<number> },
  period: number,
): (region: number) => IChartRegion | null {
  if (period <= 0 || period === Infinity)
    throw new RangeError("The chart period must be finite and positive.");
  const coordinates: Float64Array = Float64Array.from(chart.coordinates);
  for (let at: number = 2; at < coordinates.length; at += 3)
    coordinates[at] = chartPhase(coordinates[at]!, period);
  const indices: Uint32Array = Uint32Array.from(chart.indices);
  const vertexCount: number = coordinates.length / 3;
  const triangles: Map<number, number[]> = new Map();
  function addRegionRow(region: number, row: number): void {
    const rows: number[] | undefined = triangles.get(region);
    if (rows === undefined) triangles.set(region, [row]);
    else rows.push(row);
  }
  for (let i: number = 0; i < indices.length; i += 3) {
    const r0: number = coordinates[3 * indices[i]!]!;
    const r1: number = coordinates[3 * indices[i + 1]!]!;
    const r2: number = coordinates[3 * indices[i + 2]!]!;
    addRegionRow(r0, i);
    if (r1 !== r0) addRegionRow(r1, i);
    if (r2 !== r0 && r2 !== r1) addRegionRow(r2, i);
  }

  /** An offset along `v` by the shorter way round. */
  function short(offset: number): number {
    return offset - period * Math.round(offset / period);
  }

  function prepareRegion(
    region: number,
    rows: readonly number[],
  ): IChartRegion {
    const caps: Locate[] = listCaps(region, rows);
    const triCount: number = rows.length;
    const slots: Uint8Array = new Uint8Array(3 * triCount);
    const places: Float64Array = new Float64Array(9 * triCount);
    let low: number = Infinity;
    let high: number = -Infinity;
    for (let row: number = 0; row < triCount; ++row) {
      const i: number = rows[row]!;
      const v0: number = indices[i]!;
      const v1: number = indices[i + 1]!;
      const v2: number = indices[i + 2]!;
      const o0: boolean = coordinates[3 * v0] === region;
      const o1: boolean = coordinates[3 * v1] === region;
      const o2: boolean = coordinates[3 * v2] === region;
      const firstOwn: number = o0 ? 0 : o1 ? 1 : 2;
      const start: number = coordinates[3 * indices[i + firstOwn]! + 2]!;
      for (let k: number = 0; k < 3; ++k) {
        // A corner of another region stands on the first own one.
        const isOwn: boolean = k === 0 ? o0 : k === 1 ? o1 : o2;
        const slot: number = isOwn ? k : firstOwn;
        const at: number = 3 * indices[i + slot]!;
        const v: number = coordinates[at + 2]!;
        const near: number = v - period * Math.round((v - start) / period);
        slots[3 * row + k] = slot;
        places[9 * row + 3 * k] = coordinates[at + 1]!;
        places[9 * row + 3 * k + 1] = near;
        if (near < low) low = near;
        if (near > high) high = near;
      }
    }
    const flatIndices: Uint32Array = new Uint32Array(3 * triCount);
    for (let k: number = 0; k < flatIndices.length; ++k) flatIndices[k] = k;
    const nearest: ReturnType<typeof prepareNearestSurfacePoint> =
      prepareNearestSurfacePoint(places, flatIndices);
    return {
      period,
      low,
      high,
      caps,
      nearest,
      point({ triangle, weights }: INearestSurfacePoint): IChartPoint {
        const i: number = rows[triangle]!;
        const shares: [number, number, number] = [0, 0, 0];
        for (let k: number = 0; k < 3; ++k)
          shares[slots[3 * triangle + k]!]! += weights[k]!;
        return {
          vertices: [indices[i]!, indices[i + 1]!, indices[i + 2]!],
          weights: shares,
        };
      },
    };
  }

  /** The ends at which a full turn of triangles meets in one vertex. */
  function listCaps(region: number, rows: readonly number[]): Locate[] {
    const seen: Uint8Array = new Uint8Array(vertexCount);
    let first: number = Infinity;
    let firstPole: number = -1;
    let firstCount: number = 0;
    let last: number = -Infinity;
    let lastPole: number = -1;
    let lastCount: number = 0;
    for (let r: number = 0; r < rows.length; ++r) {
      const base: number = rows[r]!;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = indices[base + k]!;
        if (seen[v] === 1) continue;
        seen[v] = 1;
        if (coordinates[3 * v] !== region) continue;
        const u: number = coordinates[3 * v + 1]!;
        if (u < first) {
          first = u;
          firstPole = v;
          firstCount = 1;
        } else if (u === first) {
          ++firstCount;
        }
        if (u > last) {
          last = u;
          lastPole = v;
          lastCount = 1;
        } else if (u === last) {
          ++lastCount;
        }
      }
    }
    const caps: Locate[] = [];
    if (firstCount === 1) {
      const cap: Locate | null = prepareCap(region, rows, firstPole);
      if (cap !== null) caps.push(cap);
    }
    if (lastCount === 1) {
      const cap: Locate | null = prepareCap(region, rows, lastPole);
      if (cap !== null) caps.push(cap);
    }
    return caps;
  }

  function prepareCap(
    region: number,
    rows: readonly number[],
    pole: number,
  ): Locate | null {
    const end: number = coordinates[3 * pole + 1]!;
    const edges: [first: number, second: number, start: number, turn: number][] = [];
    for (let r: number = 0; r < rows.length; ++r) {
      const i: number = rows[r]!;
      const corner: number =
        indices[i] === pole
          ? 0
          : indices[i + 1] === pole
            ? 1
            : indices[i + 2] === pole
              ? 2
              : -1;
      if (corner < 0) continue;
      const first: number = indices[i + (corner + 1) % 3]!;
      const second: number = indices[i + (corner + 2) % 3]!;
      const start: number = coordinates[3 * first + 2]!;
      edges.push([
        first,
        second,
        start,
        short(coordinates[3 * second + 2]! - start),
      ]);
    }
    const rim: number = coordinates[3 * edges[0]![0] + 1]!;
    let turned: number = 0;
    for (let e: number = 0; e < edges.length; ++e) {
      const edge = edges[e]!;
      const first: number = edge[0];
      const second: number = edge[1];
      if (
        coordinates[3 * first] !== region ||
        coordinates[3 * first + 1] !== rim ||
        coordinates[3 * second] !== region ||
        coordinates[3 * second + 1] !== rim
      )
        return null;
      turned += edge[3];
    }
    // Only an even rim that comes round leaves the pole no `v` of its own.
    if (
      Math.abs(Math.abs(turned) - period) > 3 * Number.EPSILON * edges.length * period
    )
      return null;
    return (u: number, v: number): IChartPoint | null => {
      const out: number = (end - u) / (end - rim);
      if (out >= 0 && out <= 1)
        for (const [first, second, start, turn] of edges) {
          if (turn === 0) continue;
          const share: number = short(v - start) / turn;
          if (share >= 0 && share <= 1)
            return {
              vertices: [first, second, pole],
              weights: [out * (1 - share), out * share, 1 - out],
            };
        }
      return null;
    };
  }

  const prepared: Map<number, IChartRegion> = new Map();
  return (region: number): IChartRegion | null => {
    const found: IChartRegion | undefined = prepared.get(region);
    if (found !== undefined) return found;
    const rows: number[] | undefined = triangles.get(region);
    if (rows === undefined) return null;
    const result: IChartRegion = prepareRegion(region, rows);
    prepared.set(region, result);
    return result;
  };
}

type Locate = (u: number, v: number) => IChartPoint | null;
