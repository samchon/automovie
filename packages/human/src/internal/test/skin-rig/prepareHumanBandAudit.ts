import { AutoMovieGeometryMeshTopologyOperations, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieMeshPhysicalVertices } from "@automovie/interface";

type Point = AutoMovieVector3Tuple;
type Face = readonly [number, number, number];

interface IBand {
  /** Largest distance in metres between a chart copy and its physical row. */
  readonly seamGap: number;
  readonly volume: number;
  readonly widths: readonly number[];
  readonly stretches: readonly number[];
  readonly worstFace: number;
}

/**
 * Follow a strip of rest triangles through a pose, without cutting the moved mesh again.
 *
 * Cap the two rims with oppositely wound centroid fans. A branched or open rim
 * cannot define a slab. Ratios compare the same vertices even after a twist.
 */
export function prepareHumanBandAudit(
  positions: ArrayLike<number>, indices: ArrayLike<number>, faces: readonly number[],
  physical?: IAutoMovieMeshPhysicalVertices,
): ((posed: ArrayLike<number>) => IBand) | undefined {
  const vertices = new Map<number, number>();
  const sources = physical && AutoMovieGeometryMeshTopologyOperations.preparePhysicalSources(physical.sources);
  const physicalRows = new Map<string, number>();
  const ids: number[] = [];
  const copies: [number, number][] = [];
  const local = (index: number): number => {
    const known = vertices.get(index);
    if (known !== undefined) return known;
    const source = physical?.vertices[index];
    let row = ids.length;
    if (sources && source !== undefined && source !== null) {
      const { id, domain } = sources.at(source);
      const key = `${id}:${domain}`;
      row = physicalRows.get(key) ?? row;
      physicalRows.set(key, row);
    }
    if (row === ids.length) ids.push(index);
    else copies.push([index, row]);
    vertices.set(index, row);
    return row;
  };
  const triangles: Face[] = faces.map((i) => [
    local(indices[3 * i]!), local(indices[3 * i + 1]!), local(indices[3 * i + 2]!),
  ]);
  const size = ids.length;
  // Keep both uses so a third use cannot masquerade as a new rim.
  const edges = new Map<number, number>();
  const adjacent: number[][] = triangles.map(() => []);
  let edgeCount = 0;
  for (const [t, face] of triangles.entries()) for (let i = 0; i < 3; ++i) {
    const a = face[i]!;
    const b = face[(i + 1) % 3]!;
    if (a === b || edges.has(a * size + b)) return undefined;
    const other = edges.get(b * size + a);
    if (other === undefined) ++edgeCount;
    else {
      adjacent[t]!.push(other);
      adjacent[other]!.push(t);
    }
    edges.set(a * size + b, t);
  }
  if (!size || size - edgeCount + triangles.length !== 0) return undefined;
  const connected = new Set([0]);
  for (const t of connected) for (const other of adjacent[t]!) connected.add(other);
  if (connected.size !== triangles.length) return undefined;
  const next = new Map<number, number>();
  for (const edge of edges.keys()) {
    const a = Math.floor(edge / size), b = edge % size;
    if (edges.has(b * size + a)) continue;
    if (next.has(a)) return undefined;
    next.set(a, b);
  }
  const rims: number[][] = [];
  while (next.size) {
    const start = next.keys().next().value!;
    let here = start;
    const rim: number[] = [];
    do {
      if (!next.has(here)) return undefined;
      rim.push(here);
      const to = next.get(here)!;
      next.delete(here);
      here = to;
    } while (here !== start);
    if (rim.length < 3) return undefined;
    rims.push(rim);
  }
  if (rims.length !== 2) return undefined;
  // Equal positions with different physical identities stay separate.
  const points = (data: ArrayLike<number>): Point[] =>
    ids.map((i) => [data[3 * i]!, data[3 * i + 1]!, data[3 * i + 2]!]);
  const seamGap = (data: ArrayLike<number>, p: Point[]): number => {
    let gap = 0;
    for (const [copy, row] of copies) {
      const offset = 3 * copy;
      gap = Math.max(gap, AutoMovieGeometrySolidVector.distance(p[row]!, [data[offset]!, data[offset + 1]!, data[offset + 2]!]));
    }
    return gap;
  };
  const rest = points(positions);
  if (seamGap(positions, rest) !== 0) return undefined;
  const centre = (row: readonly number[], p: Point[]): Point =>
    AutoMovieGeometrySolidVector.scale(row.reduce<Point>((sum, i) => AutoMovieGeometrySolidVector.add(sum, p[i]!), [0, 0, 0]), 1 / row.length);
  const volume = (p: Point[]): number => {
    const origin = p[0]!;
    const q = p.map((a) => AutoMovieGeometrySolidVector.sub(a, origin));
    let sum = 0;
    for (const [a, b, c] of triangles) sum += AutoMovieGeometrySolidVector.dot(q[a]!, AutoMovieGeometrySolidVector.cross(q[b]!, q[c]!));
    for (const rim of rims) {
      const middle = centre(rim, q);
      rim.forEach((a, k) => {
        const b = rim[(k + 1) % rim.length]!;
        sum += AutoMovieGeometrySolidVector.dot(middle, AutoMovieGeometrySolidVector.cross(q[b]!, q[a]!));
      });
    }
    return sum / 6;
  };
  const before = volume(rest);
  if (!before) return undefined;
  const widths = rims.flatMap((rim) => {
    const mean = centre(rim, rest);
    const normal = rim.reduce<Point>((sum, a, i) =>
      AutoMovieGeometrySolidVector.add(sum, AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(rest[a]!, mean), AutoMovieGeometrySolidVector.sub(rest[rim[(i + 1) % rim.length]!]!, mean))), [0, 0, 0]);
    // The first cut triangle is arbitrary. Start along the rest frame axis
    // least parallel to the rim normal and project it onto the rim.
    const k = normal.map(Math.abs).indexOf(Math.min(...normal.map(Math.abs)));
    const unit: Point = [Number(k === 0), Number(k === 1), Number(k === 2)];
    const axis = AutoMovieGeometrySolidVector.cross(normal, AutoMovieGeometrySolidVector.cross(unit, normal));
    return [axis, AutoMovieGeometrySolidVector.cross(normal, axis)].map((way) => {
      const along = (i: number) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(rest[i]!, mean), way);
      const low = rim.reduce((a, b) => along(a) < along(b) ? a : b);
      const high = rim.reduce((a, b) => along(a) > along(b) ? a : b);
      const width = AutoMovieGeometrySolidVector.distance(rest[low]!, rest[high]!);
      return (p: Point[]) => AutoMovieGeometrySolidVector.distance(p[low]!, p[high]!) / width;
    });
  });
  if (widths.some((width) => !Number.isFinite(width(rest)))) return undefined;
  // In the orthonormal rest basis along AB and across it, the posed
  // map has columns u/length and (v - projection*u)/altitude.
  const basis = triangles.map(([a, b, c]) => {
    const u = AutoMovieGeometrySolidVector.sub(rest[b]!, rest[a]!);
    const v = AutoMovieGeometrySolidVector.sub(rest[c]!, rest[a]!);
    const area = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(u, v));
    const length = AutoMovieGeometrySolidVector.norm(u);
    return { a, b, c, area, length, projection: AutoMovieGeometrySolidVector.dot(u, v) / (length * length) };
  });
  if (basis.some(({ area }) => !area)) return undefined;
  const total = basis.reduce((sum, item) => sum + item.area, 0);
  return (posed) => {
    const p = points(posed);
    let worst = -1;
    let worstFace = -1;
    const pairs = basis.map(({ a, b, c, area, length, projection }, i) => {
      const u = AutoMovieGeometrySolidVector.sub(p[b]!, p[a]!);
      const v = AutoMovieGeometrySolidVector.sub(p[c]!, p[a]!);
      const x = AutoMovieGeometrySolidVector.scale(u, 1 / length);
      const y = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(v, AutoMovieGeometrySolidVector.scale(u, projection)), length / area);
      const xx = AutoMovieGeometrySolidVector.dot(x, x);
      const yy = AutoMovieGeometrySolidVector.dot(y, y);
      const large = Math.sqrt((xx + yy + Math.hypot(xx - yy, 2 * AutoMovieGeometrySolidVector.dot(x, y))) / 2);
      const small = large ? AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(u, v)) / (area * large) : 0;
      const error = Math.max(large - 1, 1 - small);
      if (error > worst) [worst, worstFace] = [error, faces[i]!];
      return { area, small, large };
    });
    const percentile = (key: "small" | "large", fraction: number): number => {
      pairs.sort((a, b) => a[key] - b[key]);
      let left = fraction * total;
      for (const pair of pairs) if ((left -= pair.area) <= 0) return pair[key];
      return pairs.at(-1)![key];
    };
    return {
      seamGap: seamGap(posed, p), volume: volume(p) / before, widths: widths.map((width) => width(p)),
      stretches: [percentile("small", 0.05), percentile("large", 0.95)], worstFace,
    };
  };
}
