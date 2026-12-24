import type { IChartPoint } from "./IChartPoint";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";
import { prepareNearestSurfacePoint } from "./prepareNearestSurfacePoint";

/**
 * Prepare the search for the point of a surface at a coordinate of its chart.
 *
 * Every vertex belongs to one region and has there a coordinate `u` along it
 * and a coordinate `v` that comes round after `period`, as on a tube. A place
 * in a triangle takes its barycentric weights in the chart. A place outside
 * every triangle takes the nearest point in the chart. A triangle between two
 * regions counts in each of them with its corners there alone.
 *
 * A region may close in one vertex at its first or last `u`, as a tube does at
 * its cap. That vertex stands for every `v`, so a place between it and the rim
 * keeps its share of the way along the rim.
 *
 * The chart is copied. Each region prepares its search at its first place.
 *
 * @param chart Flat `[region, u, v]` for each vertex, regions counted from 0,
 *   and three vertex indices for each triangle.
 * @param period How far `v` runs until it comes round.
 * @returns The point at a place, or null in a region without a triangle.
 */
export function prepareLocateChartPoint(
  chart: { coordinates: ArrayLike<number>; indices: ArrayLike<number> },
  period: number,
): (region: number, u: number, v: number) => IChartPoint | null {
  const coordinates: Float64Array = Float64Array.from(chart.coordinates);
  const indices: Uint32Array = Uint32Array.from(chart.indices);
  const triangles: Map<number, number[]> = new Map();
  for (let i: number = 0; i < indices.length; i += 3)
    for (const region of new Set([0, 1, 2].map((k: number): number => coordinates[3 * indices[i + k]!]!))) {
      const rows: number[] | undefined = triangles.get(region);
      if (rows === undefined) triangles.set(region, [i]);
      else rows.push(i);
    }

  /** An offset along `v` by the shorter way round. */
  function short(offset: number): number {
    return offset - period * Math.round(offset / period);
  }

  function prepareRegion(region: number, rows: readonly number[]): Locate {
    const caps: Locate[] = listCaps(region, rows);
    const slots: Uint8Array = new Uint8Array(3 * rows.length);
    const places: Float64Array = new Float64Array(9 * rows.length);
    let low: number = Infinity;
    let high: number = -Infinity;
    rows.forEach((i: number, row: number): void => {
      const own: number[] = [0, 1, 2].filter(
        (k: number): boolean => coordinates[3 * indices[i + k]!] === region,
      );
      const start: number = coordinates[3 * indices[i + own[0]!]! + 2]!;
      for (let k: number = 0; k < 3; ++k) {
        // A corner of another region stands on the first own one.
        const slot: number = own.includes(k) ? k : own[0]!;
        const at: number = 3 * indices[i + slot]!;
        const v: number = coordinates[at + 2]!;
        const near: number = v - period * Math.round((v - start) / period);
        slots[3 * row + k] = slot;
        places[9 * row + 3 * k] = coordinates[at + 1]!;
        places[9 * row + 3 * k + 1] = near;
        low = Math.min(low, near);
        high = Math.max(high, near);
      }
    });
    const nearest: ReturnType<typeof prepareNearestSurfacePoint> =
      prepareNearestSurfacePoint(places, Uint32Array.from(slots.keys()));
    return (u: number, v: number): IChartPoint => {
      for (const cap of caps) {
        const point: IChartPoint | null = cap(u, v);
        if (point !== null) return point;
      }
      // The triangles lie side by side without a seam, so the place is read at
      // every turn that comes within half a period of them.
      let best: INearestSurfacePoint | null = null;
      const last: number = Math.floor((high - v) / period + 0.5);
      for (let turn: number = Math.ceil((low - v) / period - 0.5); turn <= last; ++turn) {
        const found: INearestSurfacePoint | null = nearest([u, v + turn * period, 0]);
        if (found !== null && (best === null || found.distance < best.distance)) best = found;
      }
      const { triangle, weights }: INearestSurfacePoint = best!;
      const i: number = rows[triangle]!;
      const shares: [number, number, number] = [0, 0, 0];
      for (let k: number = 0; k < 3; ++k) shares[slots[3 * triangle + k]!]! += weights[k]!;
      return { vertices: [indices[i]!, indices[i + 1]!, indices[i + 2]!], weights: shares };
    };
  }

  /** The ends at which a full turn of triangles meets in one vertex. */
  function listCaps(region: number, rows: readonly number[]): Locate[] {
    const vertices: number[] = [...new Set(rows.flatMap(
      (i: number): number[] => [indices[i]!, indices[i + 1]!, indices[i + 2]!],
    ))].filter((v: number): boolean => coordinates[3 * v] === region);
    const at = (vertex: number): number => coordinates[3 * vertex + 1]!;
    let first: number = Infinity;
    let last: number = -Infinity;
    for (const vertex of vertices) {
      first = Math.min(first, at(vertex));
      last = Math.max(last, at(vertex));
    }
    return [first, last].flatMap((end: number): Locate[] => {
      const poles: number[] = vertices.filter((vertex: number): boolean => at(vertex) === end);
      const cap: Locate | null = poles.length === 1 ? prepareCap(region, rows, poles[0]!) : null;
      return cap === null ? [] : [cap];
    });
  }

  function prepareCap(region: number, rows: readonly number[], pole: number): Locate | null {
    const end: number = coordinates[3 * pole + 1]!;
    const edges: [first: number, second: number, start: number, turn: number][] = [];
    for (const i of rows) {
      const corner: number = [0, 1, 2].findIndex((k: number): boolean => indices[i + k] === pole);
      if (corner < 0) continue;
      const first: number = indices[i + (corner + 1) % 3]!;
      const second: number = indices[i + (corner + 2) % 3]!;
      const start: number = coordinates[3 * first + 2]!;
      edges.push([first, second, start, short(coordinates[3 * second + 2]! - start)]);
    }
    const rim: number = coordinates[3 * edges[0]![0] + 1]!;
    const turned: number = edges.reduce((sum: number, edge: typeof edges[0]): number => sum + edge[3], 0);
    // Only an even rim that comes round leaves the pole no `v` of its own.
    if (
      edges.some(([first, second]: typeof edges[0]): boolean => [first, second].some(
        (vertex: number): boolean =>
          coordinates[3 * vertex] !== region || coordinates[3 * vertex + 1] !== rim,
      )) ||
      Math.abs(Math.abs(turned) - period) > 3 * Number.EPSILON * edges.length * period
    )
      return null;
    return (u: number, v: number): IChartPoint | null => {
      const out: number = (end - u) / (end - rim);
      if (!(out >= 0 && out <= 1)) return null;
      for (const [first, second, start, turn] of edges) {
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

  const prepared: Map<number, Locate> = new Map();
  return (region: number, u: number, v: number): IChartPoint | null => {
    let locate: Locate | undefined = prepared.get(region);
    if (locate === undefined) {
      const rows: number[] | undefined = triangles.get(region);
      if (rows === undefined) return null;
      locate = prepareRegion(region, rows);
      prepared.set(region, locate);
    }
    return locate(u, v);
  };
}

type Locate = (u: number, v: number) => IChartPoint | null;
