import type {
  IAutoMovieFairSolidMesh,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IFairSolidMeshCellsEntryItem } from "./IFairSolidMeshCellsEntryItem";

export function fairSolidMesh(
  mesh: IAutoMovieSolidMesh.IMesh,
  regions: IAutoMovieFairSolidMesh.IRegions,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const count: number = mesh.positions.length / 3;
  if (regions.length === 0) return { success: true, value: 0 };
  let radius: number = 0;
  for (const region of regions) {
    if (
      region.vertices.length === 0 ||
      region.vertices.some((v: number): boolean => v < 0 || v >= count) ||
      region.radius <= 0
    )
      return refuseGeometry(
        "mesh",
        `fairAutoMovieSolidMesh: a region of radius ${region.radius} has no sources, a source that is no vertex, or no positive radius`,
        { path: "regions", value: region },
      );
    radius = Math.max(radius, region.radius);
  }

  // Only vertices within a generous ball of some source matter: a path shorter than the radius stays inside the ball of that radius, and
  // the two fixed rings lie within two edges more, which the ball's margin of three radii covers on any mesh whose edges near a region
  // are shorter than a radius. The sources are hashed in cells as wide as the largest reach, so each vertex reads 27 cells. The cells
  // key their integer coordinates in nested numeric maps, never strings: integer keys compare exactly, and vertex positions are read
  // in place instead of being copied into tuples.
  const cell: number = 3 * radius;
  type ICellRows = Map<
    number,
    Map<number, Map<number, IFairSolidMeshCellsEntryItem[]>>
  >;
  const cells: ICellRows = new Map();
  for (const region of regions)
    for (const v of region.vertices) {
      const p: [number, number, number] = [
        mesh.positions[3 * v]!,
        mesh.positions[3 * v + 1]!,
        mesh.positions[3 * v + 2]!,
      ];
      const cx: number = Math.floor(p[0] / cell);
      const cy: number = Math.floor(p[1] / cell);
      const cz: number = Math.floor(p[2] / cell);
      let row:
        | Map<number, Map<number, IFairSolidMeshCellsEntryItem[]>>
        | undefined = cells.get(cx);
      if (row === undefined) cells.set(cx, (row = new Map()));
      let slab: Map<number, IFairSolidMeshCellsEntryItem[]> | undefined =
        row.get(cy);
      if (slab === undefined) row.set(cy, (slab = new Map()));
      const entry: IFairSolidMeshCellsEntryItem[] = slab.get(cz) ?? [];
      if (entry.length === 0) slab.set(cz, entry);
      entry.push({ p, reach: 3 * region.radius });
    }
  function near(v: number): boolean {
    const x: number = mesh.positions[3 * v]!;
    const y: number = mesh.positions[3 * v + 1]!;
    const z: number = mesh.positions[3 * v + 2]!;
    const cx: number = Math.floor(x / cell);
    const cy: number = Math.floor(y / cell);
    const cz: number = Math.floor(z / cell);
    for (let i: number = -1; i <= 1; ++i) {
      const row:
        | Map<number, Map<number, IFairSolidMeshCellsEntryItem[]>>
        | undefined = cells.get(cx + i);
      if (row === undefined) continue;
      for (let j: number = -1; j <= 1; ++j) {
        const slab: Map<number, IFairSolidMeshCellsEntryItem[]> | undefined =
          row.get(cy + j);
        if (slab === undefined) continue;
        for (let k: number = -1; k <= 1; ++k) {
          const entry: IFairSolidMeshCellsEntryItem[] | undefined = slab.get(
            cz + k,
          );
          if (entry === undefined) continue;
          for (const s of entry) {
            const dx: number = x - s.p[0]!;
            const dy: number = y - s.p[1]!;
            const dz: number = z - s.p[2]!;
            if (dx * dx + dy * dy + dz * dz < s.reach * s.reach) return true;
          }
        }
      }
    }
    return false;
  }

  // Coincident vertices read as one: each near vertex's representative is the first near vertex at its exact position. Representatives
  // are read through dense typed arrays indexed by vertex, so the scans over every vertex and every triangle corner stay numeric.
  const representative: Int32Array = new Int32Array(count).fill(-1);
  const members: Map<number, number[]> = new Map();
  const byPosition: Map<number, Map<number, Map<number, number>>> = new Map();
  for (let v: number = 0; v < count; ++v) {
    if (!near(v)) continue;
    const x: number = mesh.positions[3 * v]!;
    const y: number = mesh.positions[3 * v + 1]!;
    const z: number = mesh.positions[3 * v + 2]!;
    let column: Map<number, Map<number, number>> | undefined =
      byPosition.get(x);
    if (column === undefined) byPosition.set(x, (column = new Map()));
    let depth: Map<number, number> | undefined = column.get(y);
    if (depth === undefined) column.set(y, (depth = new Map()));
    const first: number | undefined = depth.get(z);
    const r: number = first ?? v;
    if (first === undefined) {
      depth.set(z, v);
      members.set(v, []);
    }
    representative[v] = r;
    members.get(r)!.push(v);
  }

  // Each representative's neighbours along the edges of the triangles whose three vertices are near, kept in first-met order.
  const neighbours: Map<number, number[]> = new Map();
  function link(p: number, q: number): void {
    let list: number[] | undefined = neighbours.get(p);
    if (list === undefined) neighbours.set(p, (list = []));
    if (!list.includes(q)) list.push(q);
  }
  for (let t: number = 0; t < mesh.indices.length; t += 3) {
    const a: number = representative[mesh.indices[t]!]!;
    const b: number = representative[mesh.indices[t + 1]!]!;
    const c: number = representative[mesh.indices[t + 2]!]!;
    if (a < 0 || b < 0 || c < 0) continue;
    if (a === b || b === c || c === a) continue;
    link(a, b);
    link(b, a);
    link(b, c);
    link(c, b);
    link(c, a);
    link(a, c);
  }
  function length(p: number, q: number): number {
    return Math.hypot(
      mesh.positions[3 * p]! - mesh.positions[3 * q]!,
      mesh.positions[3 * p + 1]! - mesh.positions[3 * q + 1]!,
      mesh.positions[3 * p + 2]! - mesh.positions[3 * q + 2]!,
    );
  }

  // Each region by Dijkstra's search along the edges from all its sources at once, on a binary heap held in parallel typed arrays
  // that sift exactly as the entry pairs they replace. The settled distances index vertices densely instead of a keyed map.
  const freeList: number[] = [];
  const inFree: Uint8Array = new Uint8Array(count);
  const best: Float64Array = new Float64Array(count).fill(Infinity);
  const heapDistance: number[] = [];
  const heapVertex: number[] = [];
  function push(d: number, v: number): void {
    heapDistance.push(d);
    heapVertex.push(v);
    for (let i: number = heapDistance.length - 1; i > 0; ) {
      const parent: number = (i - 1) >> 1;
      if (heapDistance[parent]! <= heapDistance[i]!) break;
      const hd: number = heapDistance[parent]!;
      const hv: number = heapVertex[parent]!;
      heapDistance[parent] = heapDistance[i]!;
      heapVertex[parent] = heapVertex[i]!;
      heapDistance[i] = hd;
      heapVertex[i] = hv;
      i = parent;
    }
  }
  function pop(): [number, number] {
    const topD: number = heapDistance[0]!;
    const topV: number = heapVertex[0]!;
    const lastD: number = heapDistance.pop()!;
    const lastV: number = heapVertex.pop()!;
    if (heapDistance.length > 0) {
      heapDistance[0] = lastD;
      heapVertex[0] = lastV;
      for (let i: number = 0; ; ) {
        const l: number = 2 * i + 1;
        const r: number = 2 * i + 2;
        let least: number = i;
        if (l < heapDistance.length && heapDistance[l]! < heapDistance[least]!)
          least = l;
        if (r < heapDistance.length && heapDistance[r]! < heapDistance[least]!)
          least = r;
        if (least === i) break;
        const hd: number = heapDistance[least]!;
        const hv: number = heapVertex[least]!;
        heapDistance[least] = heapDistance[i]!;
        heapVertex[least] = heapVertex[i]!;
        heapDistance[i] = hd;
        heapVertex[i] = hv;
        i = least;
      }
    }
    return [topD, topV];
  }
  for (const region of regions) {
    best.fill(Infinity);
    for (const v of region.vertices) {
      const source: number = representative[v]!;
      best[source] = 0;
      push(0, source);
    }
    while (heapDistance.length > 0) {
      const [d, v] = pop();
      if (d > best[v]!) continue;
      if (!inFree[v]) {
        inFree[v] = 1;
        freeList.push(v);
      }
      for (const w of neighbours.get(v) ?? []) {
        const next: number = d + length(v, w);
        if (next < region.radius && next < best[w]!) {
          best[w] = next;
          push(next, w);
        }
      }
    }
  }

  // The two fixed rings: the first holds the fill's position at its rim, the second, with the first, its tangent plane there.
  // Membership is stamped in dense byte arrays; each ring keeps the order its vertices are first met in.
  function ring(
    inside: readonly number[],
    within: (w: number) => boolean,
  ): number[] {
    const out: number[] = [];
    const outMark: Uint8Array = new Uint8Array(count);
    for (const v of inside)
      for (const w of neighbours.get(v) ?? [])
        if (!within(w) && !outMark[w]) {
          outMark[w] = 1;
          out.push(w);
        }
    return out;
  }
  const inFirst: Uint8Array = new Uint8Array(count);
  const first: number[] = ring(freeList, (w: number): boolean => !!inFree[w]);
  for (const v of first) inFirst[v] = 1;
  const inRows = (w: number): boolean => !!inFree[w] || !!inFirst[w];
  const rows: number[] = [...freeList, ...first];
  const second: number[] = ring(rows, inRows);
  if (
    second.length === 0 ||
    rows.some(
      (v: number): boolean => !neighbours.has(v),
    )
  )
    return refuseGeometry(
      "mesh",
      "fairAutoMovieSolidMesh: a region covers its whole component, so no rim holds it",
      { path: "regions", value: regions },
    );

  // Dense local numbering: the regions' vertices first, then the first ring, then the second.
  const order: number[] = [...rows, ...second];
  const index: Int32Array = new Int32Array(count).fill(-1);
  order.forEach((v: number, i: number): void => {
    index[v] = i;
  });
  const nFree: number = freeList.length;
  const nRows: number = nFree + first.length;
  const nLocal: number = order.length;

  // The umbrella's rows at the regions and their first ring: each vertex's neighbours along the mesh's edges, all weighted one.
  const start: Int32Array = new Int32Array(nRows + 1);
  let size: number = 0;
  for (let i: number = 0; i < nRows; ++i) {
    size += neighbours.get(order[i]!)!.length;
    if (size > 0x7fffffff)
      return refuseGeometry("mesh", "fairing adjacency exceeds signed 32-bit row offsets");
    start[i + 1] = size;
  }
  const column: Int32Array = new Int32Array(size);
  for (let i: number = 0; i < nRows; ++i) {
    let offset: number = start[i]!;
    for (const w of neighbours.get(order[i]!)!) column[offset++] = index[w]!;
  }

  // The energy's operator on a displacement zero off the regions, `U^T U` at their vertices with `U` read at the rows, and its
  // diagonal for a Jacobi preconditioner: the valence squared plus one for every neighbour that is a row.
  const z: Float64Array = new Float64Array(nLocal);
  function umbrella(x: Float64Array, i: number): number {
    let sum: number = -(start[i + 1]! - start[i]!) * x[i]!;
    for (let k: number = start[i]!; k < start[i + 1]!; ++k)
      sum += x[column[k]!]!;
    return sum;
  }
  function apply(x: Float64Array, out: Float64Array): void {
    for (let k: number = 0; k < nRows; ++k) z[k] = umbrella(x, k);
    for (let i: number = 0; i < nFree; ++i) out[i] = umbrella(z, i);
  }
  const diagonal: Float64Array = new Float64Array(nFree);
  for (let i: number = 0; i < nFree; ++i) {
    let d: number = (start[i + 1]! - start[i]!) ** 2;
    for (let k: number = start[i]!; k < start[i + 1]!; ++k)
      if (column[k]! < nRows) d += 1;
    diagonal[i] = d;
  }

  // Preconditioned conjugate gradients per coordinate on the displacement, from none, to a residual a ten-billionth of the first.
  const positions: Float64Array[] = [
    new Float64Array(nLocal),
    new Float64Array(nLocal),
    new Float64Array(nLocal),
  ];
  for (let i: number = 0; i < nLocal; ++i) {
    const v: number = order[i]!;
    positions[0]![i] = mesh.positions[3 * v]!;
    positions[1]![i] = mesh.positions[3 * v + 1]!;
    positions[2]![i] = mesh.positions[3 * v + 2]!;
  }
  const full: Float64Array = new Float64Array(nLocal);
  const gradient: Float64Array = new Float64Array(nLocal);
  const [r, s, p, q, d]: Float64Array[] = Array.from(
    { length: 5 },
    (): Float64Array => new Float64Array(nFree),
  );
  function dot(a: Float64Array, b: Float64Array): number {
    let sum: number = 0;
    for (let i: number = 0; i < nFree; ++i) sum += a[i]! * b[i]!;
    return sum;
  }
  for (const x of positions) {
    apply(x, gradient);
    d.fill(0);
    for (let i: number = 0; i < nFree; ++i) {
      r[i] = -gradient[i]!;
      s[i] = r[i]! / diagonal[i]!;
      p[i] = s[i]!;
    }
    let rs: number = dot(r, s);
    const goal: number = dot(r, r) * 1e-20;
    for (
      let iteration: number = 0;
      iteration < Math.max(50, nFree) && dot(r, r) > goal;
      ++iteration
    ) {
      full.fill(0);
      full.set(p);
      apply(full, q);
      const pq: number = dot(p, q);
      if (pq <= 0) break;
      const alpha: number = rs / pq;
      for (let i: number = 0; i < nFree; ++i) {
        d[i] = d[i]! + alpha * p[i]!;
        r[i] = r[i]! - alpha * q[i]!;
        s[i] = r[i]! / diagonal[i]!;
      }
      const next: number = dot(r, s);
      for (let i: number = 0; i < nFree; ++i)
        p[i] = s[i]! + (next / rs) * p[i]!;
      rs = next;
    }
    for (let i: number = 0; i < nFree; ++i) x[i] = x[i]! + d[i]!;
  }

  // Every coincident member of a moved representative takes its new position.
  for (let i: number = 0; i < nFree; ++i)
    for (const m of members.get(order[i]!)!)
      for (let axis: number = 0; axis < 3; ++axis)
        mesh.positions[3 * m + axis] = positions[axis]![i]!;
  return { success: true, value: nFree };
}
