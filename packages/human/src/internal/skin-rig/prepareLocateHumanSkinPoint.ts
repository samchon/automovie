import type {
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanSkinPoint,
} from "@automovie/interface";

/**
 * Locate material coordinates on the skin. Prepare the immutable index
 * on the first query, as Three.js r180 Mesh.raycast prepares its bounding
 * sphere. Rendering and posing alone need neither a chart scan nor a sort.
 *
 * Each surface owner's chart lays its vertices out by station and phase.
 * A triangle across a port contributes only its edge or corner in that chart.
 * A sorted index of incident corners locates a vertex in logarithmic time.
 * A coordinate lies in the triangle whose chart holds it, at its barycentric
 * weights there, or, outside every triangle, at the chart's nearest point of
 * the nearest triangle (Ericson 2005, "Real-Time Collision Detection" 5.1.5,
 * closest point on a triangle). Phase is an angle, so each triangle's corners
 * and the coordinate are read within half a turn of the triangle's first
 * corner.
 *
 * @param mesh The skin's flat `[owner, station, phase]` per vertex, its
 *   owners' names by index and its triangles.
 * @returns The point a coordinate locates; it throws for an owner with no
 *   triangle.
 */
export function prepareLocateHumanSkinPoint(mesh: {
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  indices: ArrayLike<number>;
}): (coord: IAutoMovieHumanMaterialCoordinate) => IAutoMovieHumanSkinPoint {
  let locate: ReturnType<typeof prepareLocateHumanSkinPoint> | undefined;
  return (
    coord: IAutoMovieHumanMaterialCoordinate,
  ): IAutoMovieHumanSkinPoint => {
    locate ??= indexMaterialTriangles(mesh);
    return locate(coord);
  };
}

/** Share one pre-indexed chart lookup among all attachments on the skin. */
function indexMaterialTriangles(
  mesh: Parameters<typeof prepareLocateHumanSkinPoint>[0],
): ReturnType<typeof prepareLocateHumanSkinPoint> {
  const { coordinates, indices } = mesh;
  const ownerCount: number = mesh.owners.length;
  // A closed polar fan has one vertex at its terminal station and a
  // complete turn of incident rim edges. Open wedges keep their ordinary
  // triangle chart, even when they have just one extreme vertex.
  const ends: Int32Array = new Int32Array(2 * ownerCount).fill(-1);
  const triangles: number[][] = mesh.owners.map((): number[] => []);
  const incident: Int32Array = new Int32Array(coordinates.length / 3).fill(-1);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = coordinates[3 * indices[i]!]!;
    const b: number = coordinates[3 * indices[i + 1]!]!;
    const c: number = coordinates[3 * indices[i + 2]!]!;
    // Each owner's corners are consecutive in cyclic order. Index the
    // first one of each run, retaining the original winding.
    if (a === b && b === c) triangles[a]!.push(i);
    else {
      if (a !== c) triangles[a]!.push(i);
      if (b !== a) triangles[b]!.push(i + 1);
      if (c !== b) triangles[c]!.push(i + 2);
    }
    for (let k: number = i; k < i + 3; ++k) {
      const v: number = indices[k]!;
      if (incident[v] === -1) incident[v] = k;
    }
  }
  // Keep one incident corner per referenced vertex. The stable sort
  // breaks ties between identical material coordinates by vertex index.
  let count: number = 0;
  for (const corner of incident) {
    if (corner === -1) continue;
    incident[count++] = corner;
    const vertex: number = indices[corner]!;
    const station: number = coordinates[3 * vertex + 1]!;
    if (station === 0 || station === 1) {
      const slot: number = 2 * coordinates[3 * vertex]! + station;
      ends[slot] = ends[slot] === -1 ? vertex : -2;
    }
  }
  const corners: Int32Array = incident.subarray(0, count);
  function compareCorner(
    corner: number,
    owner: number,
    station: number,
    phase: number,
  ): number {
    const at: number = 3 * indices[corner]!;
    return (
      coordinates[at]! - owner ||
      coordinates[at + 1]! - station ||
      coordinates[at + 2]! - phase
    );
  }
  corners.sort((a: number, b: number): number => {
    const at: number = 3 * indices[b]!;
    return compareCorner(
      a,
      coordinates[at]!,
      coordinates[at + 1]!,
      coordinates[at + 2]!,
    );
  });

  // Freeze sorted corner attributes and per-owner wrapped triangle charts into
  // flat typed arrays once so subsequent `locate()` calls perform zero reads of
  // `mesh.coordinates` or `mesh.indices` and zero repeated `wrap()` / corner collapse.
  const cornerOwner: Int32Array = new Int32Array(count);
  const cornerStation: Float64Array = new Float64Array(count);
  const cornerPhase: Float64Array = new Float64Array(count);
  const cornerSlot: Uint8Array = new Uint8Array(count);
  const cornerV0: Int32Array = new Int32Array(count);
  const cornerV1: Int32Array = new Int32Array(count);
  const cornerV2: Int32Array = new Int32Array(count);
  for (let idx: number = 0; idx < count; ++idx) {
    const k: number = corners[idx]!;
    const v: number = indices[k]!;
    const at: number = 3 * v;
    cornerOwner[idx] = coordinates[at]!;
    cornerStation[idx] = coordinates[at + 1]!;
    cornerPhase[idx] = coordinates[at + 2]!;
    const base: number = k - (k % 3);
    cornerSlot[idx] = k - base;
    cornerV0[idx] = indices[base]!;
    cornerV1[idx] = indices[base + 1]!;
    cornerV2[idx] = indices[base + 2]!;
  }

  interface IOwnerChart {
    readonly fans: readonly ((
      station: number,
      phase: number,
    ) => IAutoMovieHumanSkinPoint | null)[];
    readonly count: number;
    readonly a: Int32Array;
    readonly b: Int32Array;
    readonly c: Int32Array;
    readonly ax: Float64Array;
    readonly phase: Float64Array;
    readonly bx: Float64Array;
    readonly by: Float64Array;
    readonly cx: Float64Array;
    readonly cy: Float64Array;
    readonly minStation: Float64Array;
    readonly maxStation: Float64Array;
  }

  const charts: IOwnerChart[] = new Array<IOwnerChart>(ownerCount);
  for (let owner: number = 0; owner < ownerCount; ++owner) {
    const list: number[] = triangles[owner]!;
    const n: number = list.length;
    const triA: Int32Array = new Int32Array(n);
    const triB: Int32Array = new Int32Array(n);
    const triC: Int32Array = new Int32Array(n);
    const triAx: Float64Array = new Float64Array(n);
    const triPhase: Float64Array = new Float64Array(n);
    const triBx: Float64Array = new Float64Array(n);
    const triBy: Float64Array = new Float64Array(n);
    const triCx: Float64Array = new Float64Array(n);
    const triCy: Float64Array = new Float64Array(n);
    const triMinStation: Float64Array = new Float64Array(n);
    const triMaxStation: Float64Array = new Float64Array(n);
    for (let t: number = 0; t < n; ++t) {
      const i: number = list[t]!;
      const a: number = indices[i]!;
      const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
      const c: number = indices[i % 3 === 0 ? i + 2 : i - 1]!;
      // Collapse the foreign corners onto the last point in this chart.
      // The closest-point edge tests then give them zero weight.
      const second: number = coordinates[3 * b] === owner ? b : a;
      const third: number = coordinates[3 * c] === owner ? c : second;
      const phase: number = coordinates[3 * a + 2]!;
      const ax: number = coordinates[3 * a + 1]!;
      const bx: number = coordinates[3 * second + 1]!;
      const cx: number = coordinates[3 * third + 1]!;
      triA[t] = a;
      triB[t] = b;
      triC[t] = c;
      triAx[t] = ax;
      triPhase[t] = phase;
      triBx[t] = bx;
      triBy[t] = phase + wrap(coordinates[3 * second + 2]! - phase);
      triCx[t] = cx;
      triCy[t] = phase + wrap(coordinates[3 * third + 2]! - phase);
      triMinStation[t] = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
      triMaxStation[t] = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
    }
    const fans: ((
      station: number,
      phase: number,
    ) => IAutoMovieHumanSkinPoint | null)[] = [];
    for (const end of [0, 1]) {
      const pole: number = ends[2 * owner + end]!;
      if (pole < 0) continue;
      const edges: [number, number, number, number][] = [];
      let rim: number | undefined;
      let sweep: number = 0;
      for (let t: number = 0; t < n; ++t) {
        const a: number = triA[t]!;
        const b: number = triB[t]!;
        const c: number = triC[t]!;
        if (pole !== a && pole !== b && pole !== c) continue;
        const first: number = a === pole ? b : b === pole ? c : a;
        const second: number = a === pole ? c : b === pole ? a : b;
        rim ??= coordinates[3 * first + 1]!;
        if (rim === end || coordinates[3 *
          first] !== owner || coordinates[3 *
          second] !== owner ||
            coordinates[3 * first +
              1] !== rim || coordinates[3 * second +
              1] !== rim) {
          sweep = 0;
          break;
        }
        const start: number = coordinates[3 * first + 2]!;
        const angle: number = wrap(coordinates[3 * second + 2]! - start);
        sweep += angle;
        edges.push([first, second, start, angle]);
      }
      if (rim === undefined || Math.abs(Math.abs(sweep) - 2 * Math.PI) >
          16 * Number.EPSILON * edges.length) continue;
      const span: number = end - rim;
      // The pole represents every phase. Interpolate along the rim first,
      // then toward the pole, preserving one common physical vertex.
      fans.push((
        station: number,
        phase: number,
      ): IAutoMovieHumanSkinPoint | null => {
        const radius: number = (end - station) / span;
        if (radius < 0 || radius > 1) return null;
        for (const [first, second, start, angle] of edges) {
          const share: number = wrap(phase - start) / angle;
          if (share >= 0 && share <= 1)
            return {
              vertices: [first, second, pole],
              weights: [radius * (1 - share), radius * share, 1 - radius],
            };
        }
        return null;
      });
    }
    charts[owner] = {
      fans,
      count: n,
      a: triA,
      b: triB,
      c: triC,
      ax: triAx,
      phase: triPhase,
      bx: triBx,
      by: triBy,
      cx: triCx,
      cy: triCy,
      minStation: triMinStation,
      maxStation: triMaxStation,
    };
  }

  const ownerIndex: Map<string, number> = new Map(
    mesh.owners.map((name: string, index: number): [string, number] => [
      name,
      index,
    ]),
  );
  const weights: [number, number, number] = [0, 0, 0];
  return (
    coord: IAutoMovieHumanMaterialCoordinate,
  ): IAutoMovieHumanSkinPoint => {
    const owner: number | undefined = ownerIndex.get(coord.owner);
    if (owner === undefined || charts[owner]!.count === 0)
      throw new Error(
        `IAutoMovieHumanPreparedSkin.locate: no triangle of surface owner "${coord.owner}"`,
      );
    const station: number = coord.station;
    const coordPhase: number = coord.phase;
    let lo: number = 0;
    let hi: number = count;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      const cmp: number =
        cornerOwner[mid]! - owner ||
        cornerStation[mid]! - station ||
        cornerPhase[mid]! - coordPhase;
      if (cmp < 0) lo = mid + 1;
      else hi = mid;
    }
    if (
      lo < count &&
      cornerOwner[lo] === owner &&
      cornerStation[lo] === station &&
      cornerPhase[lo] === coordPhase
    ) {
      const unit: [number, number, number] = [0, 0, 0];
      unit[cornerSlot[lo]!] = 1;
      return {
        vertices: [cornerV0[lo]!, cornerV1[lo]!, cornerV2[lo]!],
        weights: unit,
      };
    }
    const chart: IOwnerChart = charts[owner]!;
    for (const fan of chart.fans) {
      const point: IAutoMovieHumanSkinPoint | null = fan(station, coordPhase);
      if (point !== null) return point;
    }
    const triCount: number = chart.count;
    const triA: Int32Array = chart.a;
    const triB: Int32Array = chart.b;
    const triC: Int32Array = chart.c;
    const triAx: Float64Array = chart.ax;
    const triPhase: Float64Array = chart.phase;
    const triBx: Float64Array = chart.bx;
    const triBy: Float64Array = chart.by;
    const triCx: Float64Array = chart.cx;
    const triCy: Float64Array = chart.cy;
    const triMinStation: Float64Array = chart.minStation;
    const triMaxStation: Float64Array = chart.maxStation;
    let best: IAutoMovieHumanSkinPoint | null = null;
    let nearest: number = Infinity;
    for (let t: number = 0; t < triCount; ++t) {
      // Exact station-axis lower bound: dStation^2 <= dx^2 + dy^2.
      const minS: number = triMinStation[t]!;
      const maxS: number = triMaxStation[t]!;
      if (station < minS) {
        const ds: number = minS - station;
        if (ds * ds >= nearest) continue;
      } else if (station > maxS) {
        const ds: number = station - maxS;
        if (ds * ds >= nearest) continue;
      }
      const ax: number = triAx[t]!;
      const phase: number = triPhase[t]!;
      const bx: number = triBx[t]!;
      const by: number = triBy[t]!;
      const cx: number = triCx[t]!;
      const cy: number = triCy[t]!;
      const py: number = phase + wrap(coordPhase - phase);
      closest(ax, phase, bx, by, cx, cy, station, py, weights);
      const dx: number = weights[0] * ax + weights[1] * bx + weights[2] * cx -
        station;
      const dy: number = weights[0] * phase + weights[1] * by + weights[2] * cy -
        py;
      const distance: number = dx * dx + dy * dy;
      if (distance < nearest) {
        nearest = distance;
        best = {
          vertices: [triA[t]!, triB[t]!, triC[t]!],
          weights: [weights[0], weights[1], weights[2]],
        };
        if (distance === 0) break;
      }
    }
    return best!;
  };
}

/** An angle difference within half a turn. */
function wrap(angle: number): number {
  return angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));
}

/**
 * The barycentric weights of the point of triangle `abc` nearest `p`, by
 * Voronoi region (Ericson 2005, 5.1.5); a degenerate edge or face answers its
 * first corner.
 */
function closest(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  px: number,
  py: number,
  out: [number, number, number],
): void {
  const set = (u: number, v: number, w: number): void => {
    out[0] = u;
    out[1] = v;
    out[2] = w;
  };
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const d1: number = abx * (px - ax) + aby * (py - ay);
  const d2: number = acx * (px - ax) + acy * (py - ay);
  if (d1 <= 0 && d2 <= 0) return set(1, 0, 0);
  const d3: number = abx * (px - bx) + aby * (py - by);
  const d4: number = acx * (px - bx) + acy * (py - by);
  if (d3 >= 0 && d4 <= d3) return set(0, 1, 0);
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v: number = d1 - d3 > 0 ? d1 / (d1 - d3) : 0;
    return set(1 - v, v, 0);
  }
  const d5: number = abx * (px - cx) + aby * (py - cy);
  const d6: number = acx * (px - cx) + acy * (py - cy);
  if (d6 >= 0 && d5 <= d6) return set(0, 0, 1);
  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w: number = d2 - d6 > 0 ? d2 / (d2 - d6) : 0;
    return set(1 - w, 0, w);
  }
  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const span: number = d4 - d3 + (d5 - d6);
    const w: number = span > 0 ? (d4 - d3) / span : 0;
    return set(0, 1 - w, w);
  }
  const total: number = va + vb + vc;
  if (!(total > 0)) return set(1, 0, 0);
  const v: number = vb / total;
  const w: number = vc / total;
  set(1 - v - w, v, w);
}
