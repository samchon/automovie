import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = AutoMovieVector3Tuple;
type Face = readonly [number, number, number];

interface IBand {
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
): ((posed: ArrayLike<number>) => IBand) | undefined {
  const vertices = new Map<number, number>();
  const local = (index: number): number => {
    if (!vertices.has(index)) vertices.set(index, vertices.size);
    return vertices.get(index)!;
  };
  const triangles: Face[] = faces.map((i) => [
    local(indices[3 * i]!), local(indices[3 * i + 1]!), local(indices[3 * i + 2]!),
  ]);
  const size = vertices.size;
  const edges = new Set<number>();
  for (const face of triangles) for (let i = 0; i < 3; ++i) {
    const a = face[i]!;
    const b = face[(i + 1) % 3]!;
    if (!edges.delete(b * size + a)) edges.add(a * size + b);
  }
  const next = new Map<number, number>();
  for (const edge of edges) next.set(Math.floor(edge / size), edge % size);
  if (next.size !== edges.size) return undefined;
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
  const ids = [...vertices.keys()];
  const points = (data: ArrayLike<number>): Point[] =>
    ids.map((i) => [data[3 * i]!, data[3 * i + 1]!, data[3 * i + 2]!]);
  const rest = points(positions);
  const centre = (row: readonly number[], p: Point[]): Point =>
    V.scale(row.reduce<Point>((sum, i) => V.add(sum, p[i]!), [0, 0, 0]), 1 / row.length);
  const volume = (p: Point[]): number => {
    const origin = p[0]!;
    const q = p.map((a) => V.sub(a, origin));
    let sum = 0;
    for (const [a, b, c] of triangles) sum += V.dot(q[a]!, V.cross(q[b]!, q[c]!));
    for (const rim of rims) {
      const middle = centre(rim, q);
      rim.forEach((a, k) => {
        const b = rim[(k + 1) % rim.length]!;
        sum += V.dot(middle, V.cross(q[b]!, q[a]!));
      });
    }
    return sum / 6;
  };
  const before = volume(rest);
  if (!before) return undefined;
  const widths = rims.flatMap((rim) => {
    const mean = centre(rim, rest);
    const normal = rim.reduce<Point>((sum, a, i) =>
      V.add(sum, V.cross(V.sub(rest[a]!, mean), V.sub(rest[rim[(i + 1) % rim.length]!]!, mean))), [0, 0, 0]);
    // The first cut triangle is arbitrary. Start along the rest frame axis
    // least parallel to the rim normal and project it onto the rim.
    const k = normal.map(Math.abs).indexOf(Math.min(...normal.map(Math.abs)));
    const unit: Point = [Number(k === 0), Number(k === 1), Number(k === 2)];
    const axis = V.cross(normal, V.cross(unit, normal));
    return [axis, V.cross(normal, axis)].map((way) => {
      const along = (i: number) => V.dot(V.sub(rest[i]!, mean), way);
      const low = rim.reduce((a, b) => along(a) < along(b) ? a : b);
      const high = rim.reduce((a, b) => along(a) > along(b) ? a : b);
      const width = V.distance(rest[low]!, rest[high]!);
      return (p: Point[]) => V.distance(p[low]!, p[high]!) / width;
    });
  });
  // In the orthonormal rest basis along AB and across it, the posed
  // map has columns u/length and (v - projection*u)/altitude.
  const basis = triangles.map(([a, b, c]) => {
    const u = V.sub(rest[b]!, rest[a]!);
    const v = V.sub(rest[c]!, rest[a]!);
    const area = V.norm(V.cross(u, v));
    const length = V.norm(u);
    return { a, b, c, area, length, projection: V.dot(u, v) / (length * length) };
  });
  if (basis.some(({ area }) => !area)) return undefined;
  const total = basis.reduce((sum, item) => sum + item.area, 0);
  return (posed) => {
    const p = points(posed);
    let worst = -1;
    let worstFace = -1;
    const pairs = basis.map(({ a, b, c, area, length, projection }, i) => {
      const u = V.sub(p[b]!, p[a]!);
      const v = V.sub(p[c]!, p[a]!);
      const x = V.scale(u, 1 / length);
      const y = V.scale(V.sub(v, V.scale(u, projection)), length / area);
      const xx = V.dot(x, x);
      const yy = V.dot(y, y);
      const large = Math.sqrt((xx + yy + Math.hypot(xx - yy, 2 * V.dot(x, y))) / 2);
      const small = large ? V.norm(V.cross(u, v)) / (area * large) : 0;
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
      volume: volume(p) / before, widths: widths.map((width) => width(p)),
      stretches: [percentile("small", 0.05), percentile("large", 0.95)], worstFace,
    };
  };
}
