import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurface } from "./IHumanSurface";

/**
 * Keep the one sheet of a surface that encloses the body.
 *
 * Joined parts can also enclose a cavity between them, and the rim of one part
 * can stand out of another as a separate crumb. Neither is skin, and no weight
 * reaches them from the skeleton. The notes name each piece that is left out.
 */
export function keepOuterSkin(surface: IHumanSurface): IHumanSurface {
  const { positions: p, normals, owners, charts, indices } = surface;
  const count = indices.length / 3;
  if (!count) return surface;
  const parent: Int32Array = Int32Array.from({ length: count }, (_, t) => t);
  const find = (v: number): number => {
    while (parent[v] !== v) {
      const above: number = parent[parent[v]!]!;
      parent[v] = above;
      v = above;
    }
    return v;
  };
  // Join faces across edges. Two closed sheets can touch at just one
  // vertex. Bucket each side by its lesser endpoint, then index the
  // opposite endpoint inside that bucket without packing a pair of IDs.
  const head = new Int32Array(owners.length).fill(-1);
  const next = new Int32Array(indices.length);
  const other = (i: number): number => indices[i % 3 === 2 ? i - 2 : i + 1]!;
  for (let i = 0; i < indices.length; ++i) {
    const low = Math.min(indices[i]!, other(i));
    next[i] = head[low]!;
    head[low] = i;
  }
  const places = new Int32Array(owners.length).fill(-1);
  for (let v = 0; v < head.length; ++v) {
    for (let i = head[v]!; i >= 0; i = next[i]!) {
      const high = Math.max(indices[i]!, other(i));
      const face = Math.floor(i / 3);
      const first = places[high]!;
      if (first < 0) places[high] = face;
      else {
        const a = find(first);
        const b = find(face);
        parent[Math.max(a, b)] = Math.min(a, b);
      }
    }
    for (let i = head[v]!; i >= 0; i = next[i]!)
      places[Math.max(indices[i]!, other(i))] = -1;
  }

  // Use one corner of each closed sheet as the tetrahedron origin so
  // translation does not swamp the signed volume of a small piece.
  const volumes = new Float64Array(count);
  const faces = new Uint32Array(count);
  for (let t = 0; t < count; ++t) {
    const root = find(t);
    const o = 3 * indices[3 * root]!;
    const a = 3 * indices[3 * t]!;
    const b = 3 * indices[3 * t + 1]!;
    const c = 3 * indices[3 * t + 2]!;
    ++faces[root]!;
    const x = p[o]!, y = p[o + 1]!, z = p[o + 2]!;
    const bx = p[b]! - x, by = p[b + 1]! - y, bz = p[b + 2]! - z;
    const cx = p[c]! - x, cy = p[c + 1]! - y, cz = p[c + 2]! - z;
    volumes[root]! += (p[a]! - x) * (by * cz - bz * cy)
      + (p[a + 1]! - y) * (bz * cx - bx * cz)
      + (p[a + 2]! - z) * (bx * cy - by * cx);
  }
  let outer = 0;
  for (let root = 1; root < count; ++root) {
    if (!faces[root]) continue;
    const volume = volumes[root]!;
    const best = volumes[outer]!;
    if (volume > 0 ? volume > best : best <= 0 && volume < best) outer = root;
  }
  const loose: IAutoMovieConstructionDiagnostic[] = [];
  if (volumes[outer]! <= 0) loose.push({
    node: surface.parts[owners[indices[3 * outer]!]!]!,
    contract: "the outer skin encloses positive volume",
    detail: "No sheet faces outward. The largest sheet is retained with its original winding.",
  });
  if (faces[outer] === count) {
    let used = 0;
    for (const vertex of indices) if (places[vertex] === -1) {
      places[vertex] = 0;
      ++used;
    }
    if (used === owners.length)
      return loose.length ? { ...surface, notes: [...surface.notes, ...loose] } : surface;
  }
  for (let root = 0; root < count; ++root)
    if (faces[root] && root !== outer) loose.push({
      node: surface.parts[owners[indices[3 * root]!]!]!, contract: "one piece of skin",
      // A tetrahedron over a triangle holds a sixth of its triple product.
      detail: `A ${volumes[root]! < 0 ? "cavity" : "loose piece"} of ${faces[root]} triangles and ${
        Math.abs(volumes[root]! / 6 * 1e9).toFixed(3)} cubic millimetres is left out at ${
        [0, 1, 2].map((axis) => p[3 * indices[3 * root]! + axis]!.toFixed(4)).join(", ")} metres.`,
    });
  const kept: number[] = [];
  const retained = indices.filter((_, i) => find(Math.floor(i / 3)) === outer);
  for (const v of retained) places[v] = 0;
  for (let v = 0; v < owners.length; ++v)
    if (places[v] === 0) places[v] = kept.push(v) - 1;
  const pick = (source: Float64Array, width: number): Float64Array =>
    Float64Array.from(
      { length: width * kept.length },
      (_, i) => source[width * kept[Math.floor(i / width)]! + i % width]!,
    );
  return {
    ...surface,
    notes: [...surface.notes, ...loose],
    positions: pick(p, 3),
    normals: pick(normals, 3),
    charts: pick(charts, 2),
    owners: Int32Array.from(kept, (v) => owners[v]!),
    indices: retained.map((v) => places[v]!),
  };
}
