import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IFlatEdge } from "./IFlatEdge";
import type { IFlatLineInput } from "./IFlatLineInput";
import { signedFeatureError } from "./signedFeatureError";

/**
 * Hand the normals beside triangles without area across them.
 *
 * Such a triangle is a segment: its long edge lies on its two short ones, and
 * triangles of this kind that share an edge lie on one line. The faces around
 * the line meet each other there, although no edge of the mesh joins them. Each
 * edge of the line receives the normals of all faces beside it, piece by piece,
 * and a corner of one face inside the edge of another receives that face over
 * its half turn. Corners that rounding cannot tell apart share their sums.
 *
 * @returns The edges of those lines, by edge.
 */
export function spreadFlatNormals(
  props: IFlatLineInput,
): Map<number, IFlatEdge> {
  const { corners, triV, triE, edgeLow, edgeHigh, edgeTri0, edgeTri1, triRawN, vertRawN } = props;
  const flat: Set<number> = new Set(props.flat);
  const seen: Set<number> = new Set();
  const result: Map<number, IFlatEdge> = new Map();
  for (const seed of flat) {
    if (seen.has(seed)) continue;
    seen.add(seed);
    const line: number[] = [seed];
    const edges: Set<number> = new Set();
    const vertices: Set<number> = new Set();
    for (const t of line)
      for (let k: number = 0; k < 3; ++k) {
        const e: number = triE[3 * t + k]!;
        edges.add(e);
        vertices.add(triV[3 * t + k]!);
        for (const next of [edgeTri0[e]!, edgeTri1[e]!])
          if (flat.has(next) && !seen.has(next)) {
            seen.add(next);
            line.push(next);
          }
      }

    // The two ends of the line, and where each vertex stands between them.
    const start: number = farthest(corners, vertices, triV[3 * seed]!);
    const end: number = farthest(corners, vertices, start);
    const length2: number = along(corners, start, end, end);
    const place: Map<number, number> = new Map();
    for (const v of vertices)
      place.set(v, along(corners, start, end, v) / length2);
    const ordered: number[] = [...vertices].sort(
      (a, b) => place.get(a)! - place.get(b)!,
    );

    const near: number = props.near / Math.sqrt(length2);
    const stations: { at: number; vertices: number[] }[] = [];
    for (const v of ordered) {
      const at: number = place.get(v)!;
      const last = stations.at(-1);
      if (last !== undefined && at - last.at <= near) last.vertices.push(v);
      else stations.push({ at, vertices: [v] });
    }
    const station: Map<number, number> = new Map();
    stations.forEach((s, i): void => {
      for (const v of s.vertices) station.set(v, i);
    });

    // The faces beside the line, each over the stations its edge spans.
    const faces: { low: number; high: number; triangle: number }[] = [];
    for (const e of edges) {
      const a: number = station.get(edgeLow[e]!)!;
      const b: number = station.get(edgeHigh[e]!)!;
      for (const triangle of [edgeTri0[e]!, edgeTri1[e]!])
        if (triangle >= 0 && !flat.has(triangle))
          faces.push({ low: Math.min(a, b), high: Math.max(a, b), triangle });
    }
    const pieces: { normal: [number, number, number]; rim: boolean }[] = [];
    for (let i: number = 0; i + 1 < stations.length; ++i) {
      const beside = faces.filter((f): boolean => f.low <= i && i < f.high);
      const normal: [number, number, number] = sum(
        triRawN,
        beside.map((f): number => f.triangle),
      );
      if (beside.length > 0 && normal.every((v): boolean => v === 0))
        throw signedFeatureError();
      pieces.push({ normal, rim: beside.length === 1 });
    }
    stations.forEach((s, i): void => {
      const normal: [number, number, number] = sum(vertRawN, s.vertices);
      const through: [number, number, number] = sum(
        triRawN,
        faces.filter((f): boolean => f.low < i && i < f.high).map((f): number => f.triangle),
      );
      for (const v of s.vertices)
        for (let k: number = 0; k < 3; ++k)
          vertRawN[3 * v + k] = normal[k]! + Math.PI * through[k]!;
    });

    for (const e of edges) {
      const from: number = station.get(edgeLow[e]!)!;
      const to: number = station.get(edgeHigh[e]!)!;
      if (from === to) {
        const v: number = 3 * edgeLow[e]!;
        result.set(
          e,
          describeEdge(
            [],
            [
              {
                normal: [vertRawN[v]!, vertRawN[v + 1]!, vertRawN[v + 2]!],
                rim: false,
              },
            ],
          ),
        );
        continue;
      }
      const inner: number[] = [];
      for (let i: number = Math.min(from, to) + 1; i < Math.max(from, to); ++i)
        inner.push((stations[i]!.at - stations[from]!.at) / (stations[to]!.at - stations[from]!.at));
      const own = pieces.slice(Math.min(from, to), Math.max(from, to));
      result.set(
        e,
        from < to
          ? describeEdge(inner, own)
          : describeEdge(inner.reverse(), own.reverse()),
      );
    }
  }
  return result;
}

/** Bring one edge's pieces to unit normals. */
function describeEdge(
  ends: number[],
  pieces: readonly { normal: [number, number, number]; rim: boolean }[],
): IFlatEdge {
  const raw: number[] = pieces.flatMap((p): number[] => p.normal);
  const unit: number[] = pieces.flatMap((p): number[] => {
    const length: number = hypotBinary64(p.normal[0], p.normal[1], p.normal[2]);
    return p.normal.map((v): number => (length === 0 ? 0 : v / length));
  });
  return { ends, raw, unit, rim: pieces.map((p): boolean => p.rim) };
}

/** Add the listed rows of a table of triples. */
function sum(
  table: Float64Array,
  rows: readonly number[],
): [number, number, number] {
  const total: [number, number, number] = [0, 0, 0];
  for (const row of rows)
    for (let k: number = 0; k < 3; ++k)
      total[k] = total[k]! + table[3 * row +
      k]!;
  return total;
}

/** Project `v - a` on `b - a`, square metres. */
function along(corners: Float64Array, a: number, b: number, v: number): number {
  let total: number = 0;
  for (let k: number = 0; k < 3; ++k)
    total +=
      (corners[3 * v +
      k]! -
      corners[3 * a +
      k]!) * (corners[3 * b +
      k]! -
      corners[3 * a +
      k]!);
  return total;
}

/** Find the vertex of the set farthest from `from`. */
function farthest(
  corners: Float64Array,
  vertices: ReadonlySet<number>,
  from: number,
): number {
  let best: number = from;
  let distance: number = 0;
  for (const v of vertices) {
    const length: number = along(corners, from, v, v);
    if (length > distance) {
      distance = length;
      best = v;
    }
  }
  return best;
}
