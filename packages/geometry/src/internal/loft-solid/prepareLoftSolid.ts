import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ICubicKnotWeights } from "./ICubicKnotWeights";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { sumTriangleDipoles } from "./sumTriangleDipoles";
import { weighCubicKnots } from "./weighCubicKnots";

/**
 * Loft closed sketches into a closed solid.
 *
 * A periodic cubic closes every sketch and a cubic runs through the sketches.
 * At an end the curve of one side runs over the tip point into the curve of the
 * opposite side, so the end is round. Without ends the sketches close into a
 * ring.
 */
export function prepareLoftSolid(sketch: ILoftSolidSketch): ILoftSolid {
  const { rows, corners = [], start, end } = sketch;
  const n: number = rows.length;
  const m: number = rows[0]!.length;
  const tips: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] | null = start && end ? [start, end] : null;
  const spill: number = tips ? Math.min(3, n) : 0;
  const sequence: { row: number; turned: boolean }[] = [
    ...Array.from({ length: spill }, (_, i) => ({ row: spill - 1 - i, turned: true })),
    ...Array.from({ length: tips ? n + 2 : n }, (_, i) => ({ row: tips ? i - 1 : i, turned: false })),
    ...Array.from({ length: spill }, (_, i) => ({ row: n - 1 - i, turned: true })),
  ];
  const point = (e: number, j: number): AutoMovieVector3Tuple => {
    const { row, turned } = sequence[e % sequence.length]!;
    if (tips && row < 0) return tips[0];
    if (tips && row >= n) return tips[1];
    return rows[row]![(j + (turned ? m / 2 : 0)) % m]!;
  };
  const gap = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number =>
    Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // Knots follow the mean chords, the same for all curves of one direction.
  const stations: number[] = [0];
  for (let e = 1; e < sequence.length + (tips ? 0 : 1); ++e) {
    let mean: number = 0;
    for (let j = 0; j < m; ++j) mean += gap(point(e - 1, j), point(e, j)) / m;
    stations.push(stations[e - 1]! + mean);
  }
  const phases: number[] = [0];
  for (let j = 0; j < m; ++j) {
    let mean: number = 0;
    for (const row of rows) mean += gap(row[j]!, row[(j + 1) % m]!) / n;
    phases.push(phases[j]! + mean);
  }

  // Readings follow the curved surface between samples, so these may be coarser
  // than the cells.
  const step: number = 2 * sketch.detail;
  const spread = (
    from: number, to: number, size: (i: number) => number, breaks: readonly number[] = [],
  ): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = from; i < to; ++i) {
      // A curve may turn a quarter between two sketch points.
      const parts: number = Math.max(4, Math.ceil(size(i) / step));
      for (let k = 0; k < parts; ++k) out.push([i, k / parts]);
      // Both sides of a corner have their own normal there.
      if (breaks.includes((i + 1) % to)) out.push([i, 1]);
    }
    return out;
  };
  const reach = (e: number): number => {
    let far: number = 0;
    for (let j = 0; j < m; ++j) far = Math.max(far, gap(point(e, j), point(e + 1, j)));
    return far;
  };
  const us: [number, number][] = tips ? spread(spill, spill + n + 1, reach).slice(1) : spread(0, n, reach);
  const vs: [number, number][] = spread(
    0, m, (j) => Math.max(...rows.map((row) => gap(row[j]!, row[(j + 1) % m]!))), corners,
  );
  const along: ICubicKnotWeights = tips
    ? weighCubicKnots(stations, us) : weighCubicKnots(stations.slice(0, n), us, stations[n]!);
  const around: ICubicKnotWeights = weighCubicKnots(phases.slice(0, m), vs, phases[m]!, corners);

  const wide: number = vs.length;
  const first: number = tips ? 1 : 0;
  const count: number = us.length * wide + 2 * first;
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  const charts: Float64Array = new Float64Array(2 * count);
  // Trust runs straight between the sketch points. The tips have none.
  const trust: Float64Array | undefined = sketch.trust && new Float64Array(count);
  const trusted = (e: number, j: number): number => {
    const { row } = sequence[e % sequence.length]!;
    return row < 0 || row >= n ? 0 : sketch.trust![row]![j % m]!;
  };
  if (tips) {
    positions.set(tips[0], 0);
    positions.set(tips[1], 3 * (count - 1));
    charts.set([-1, 0], 0);
    charts.set([n, 0], 2 * (count - 1));
  }
  const spine: Float64Array = new Float64Array(3 * m);
  const speed: Float64Array = new Float64Array(3 * m);
  for (let r = 0; r < us.length; ++r) {
    spine.fill(0);
    speed.fill(0);
    const station: number = sequence[us[r]![0]]!.row + us[r]![1];
    for (let e = 0; e < sequence.length; ++e) {
      const w: number = along.value[r]![e]!;
      const d: number = along.slope[r]![e]!;
      for (let j = 0; j < m; ++j) {
        const p: AutoMovieVector3Tuple = point(e, j);
        for (let a = 0; a < 3; ++a) {
          spine[3 * j + a]! += w * p[a]!;
          speed[3 * j + a]! += d * p[a]!;
        }
      }
    }
    for (let c = 0; c < wide; ++c) {
      const id: number = first + r * wide + c;
      const [p, pu, pv] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let j = 0; j < m; ++j)
        for (let a = 0; a < 3; ++a) {
          p[a]! += around.value[c]![j]! * spine[3 * j + a]!;
          pu[a]! += around.value[c]![j]! * speed[3 * j + a]!;
          pv[a]! += around.slope[c]![j]! * spine[3 * j + a]!;
        }
      positions.set(p, 3 * id);
      const [j, share]: [number, number] = vs[c]!;
      charts.set([station, (phases[j]! + share * (phases[j + 1]! - phases[j]!)) / phases[m]!], 2 * id);
      if (trust) {
        const [e, f]: [number, number] = us[r]!;
        trust[id] = (1 - f) * ((1 - share) * trusted(e, j) + share * trusted(e, j + 1))
          + f * ((1 - share) * trusted(e + 1, j) + share * trusted(e + 1, j + 1));
      }
      const normal: number[] = [
        pv[1]! * pu[2]! - pv[2]! * pu[1]!, pv[2]! * pu[0]! - pv[0]! * pu[2]!, pv[0]! * pu[1]! - pv[1]! * pu[0]!,
      ];
      const size: number = Math.hypot(...normal) || 1;
      normals.set(normal.map((x) => x / size), 3 * id);
    }
  }

  const triangles: number[] = [];
  const at = (r: number, c: number): number => first + (r % us.length) * wide + c % wide;
  if (tips) for (const [tip, ring] of [[0, 0], [count - 1, us.length - 1]] as const) {
    const sum: number[] = [0, 0, 0];
    for (let c = 0; c < wide; ++c) for (let a = 0; a < 3; ++a) sum[a]! += normals[3 * at(ring, c) + a]!;
    const size: number = Math.hypot(...sum) || 1;
    normals.set(sum.map((x) => x / size), 3 * tip);
  }
  for (let c = 0; c < wide; ++c) {
    // Nothing lies between the two sides of a corner.
    if (vs[c]![1] === 1) continue;
    if (tips) {
      triangles.push(0, at(0, c + 1), at(0, c));
      triangles.push(count - 1, at(us.length - 1, c), at(us.length - 1, c + 1));
    }
    for (let r = 1; r < us.length + (tips ? 0 : 1); ++r) {
      triangles.push(at(r - 1, c), at(r - 1, c + 1), at(r, c + 1));
      triangles.push(at(r - 1, c), at(r, c + 1), at(r, c));
    }
  }
  // Sketches may turn either way about their line. Normals point outwards.
  let volume: number = 0;
  for (let k = 0; k < triangles.length; k += 3) {
    const [a, b, c] = [3 * triangles[k]!, 3 * triangles[k + 1]!, 3 * triangles[k + 2]!];
    volume += positions[a]! * (positions[b + 1]! * positions[c + 2]! - positions[b + 2]! * positions[c + 1]!)
      - positions[a + 1]! * (positions[b]! * positions[c + 2]! - positions[b + 2]! * positions[c]!)
      + positions[a + 2]! * (positions[b]! * positions[c + 1]! - positions[b + 1]! * positions[c]!);
  }
  if (volume < 0) {
    for (let i = 0; i < normals.length; ++i) normals[i]! *= -1;
    for (let k = 0; k < triangles.length; k += 3)
      [triangles[k + 1], triangles[k + 2]] = [triangles[k + 2]!, triangles[k + 1]!];
  }
  const hierarchy: ReturnType<typeof buildTriangleHierarchy> = buildTriangleHierarchy(positions, triangles);
  return {
    detail: sketch.detail, positions, normals, charts, ...(trust && { trust }), period: tips ? 0 : n, ...hierarchy,
    dipoles: sumTriangleDipoles(positions, hierarchy.triangles, hierarchy.nodes),
    recent: new Int32Array(1), ball: new Float64Array(5),
    rings: { sequence, along, around },
  };
}
