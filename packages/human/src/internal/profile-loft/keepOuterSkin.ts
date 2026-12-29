import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurface } from "./IHumanSurface";

/**
 * Keep the one sheet of a surface that encloses the body.
 *
 * Joined parts can also enclose a cavity between them, and the rim of one part
 * can stand out of another as a separate crumb. Neither is skin, and no weight
 * reaches them from the skeleton. The notes name each piece that is left out.
 */
export function keepOuterSkin(surface: IHumanSurface): IHumanSurface;
export function keepOuterSkin(surface: Omit<IHumanSurface, "normals">): Omit<IHumanSurface, "normals">;
export function keepOuterSkin(
  surface: Omit<IHumanSurface, "normals"> & Partial<Pick<IHumanSurface, "normals">>,
): Omit<IHumanSurface, "normals"> {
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
  const head = new Int32Array(owners.length);
  const next = new Int32Array(indices.length);
  const places = new Int32Array(owners.length).fill(-1);
  let used = 0;
  function bucket(i: number, a: number, b: number): void {
    // Each corner starts exactly one side. Count its vertex here, before
    // the same array takes the first side ending at each upper endpoint.
    if (places[a] === -1) {
      places[a] = -2;
      ++used;
    }
    const low = Math.min(a, b);
    next[i] = head[low]!;
    // A one-based link leaves zero for the end of the bucket. The sign
    // tells whether the higher endpoint starts or ends this directed side.
    head[low] = a > b ? -(i + 1) : i + 1;
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    bucket(i, a, b);
    bucket(i + 1, b, c);
    bucket(i + 2, c, a);
  }
  let sheets = count;
  for (let v = 0; v < head.length; ++v) {
    for (let link = head[v]!; link !== 0;) {
      const i = Math.abs(link) - 1;
      const following = next[i]!;
      const high = indices[link < 0 ? i : i % 3 === 2 ? i - 2 : i + 1]!;
      const first = places[high]!;
      // A consumed link can name its bucket. A later bucket that ends at
      // the same vertex then replaces the stale side without clearing a row.
      if (first < 0 || next[first] !== v) {
        places[high] = i;
        next[i] = v;
      } else {
        const a = find(Math.floor(first / 3));
        const b = find(Math.floor(i / 3));
        if (a !== b) {
          parent[Math.max(a, b)] = Math.min(a, b);
          --sheets;
        }
      }
      link = following;
    }
  }

  // Use one corner of each closed sheet as the tetrahedron origin so
  // translation does not swamp the signed volume of a small piece.
  // A connected surface has root zero because each union retains the
  // smaller of its roots. Only separate sheets need a table of roots.
  const roots = sheets === 1 ? 1 : count;
  const volumes = new Float64Array(roots);
  const faces = new Uint32Array(roots);
  let prior = -1, x = 0, y = 0, z = 0;
  for (let t = 0; t < count; ++t) {
    // Unions always point to a smaller index. Its final root is already
    // known in this forward pass and can be reused when copying faces.
    const root = sheets === 1 ? 0 : parent[parent[t]!]!;
    if (sheets !== 1) parent[t] = root;
    if (root !== prior) {
      const o = 3 * indices[3 * root]!;
      x = p[o]!;
      y = p[o + 1]!;
      z = p[o + 2]!;
      prior = root;
    }
    const a = 3 * indices[3 * t]!;
    const b = 3 * indices[3 * t + 1]!;
    const c = 3 * indices[3 * t + 2]!;
    ++faces[root]!;
    const bx = p[b]! - x, by = p[b + 1]! - y, bz = p[b + 2]! - z;
    const cx = p[c]! - x, cy = p[c + 1]! - y, cz = p[c + 2]! - z;
    volumes[root]! += (p[a]! - x) * (by * cz - bz * cy)
      + (p[a + 1]! - y) * (bz * cx - bx * cz)
      + (p[a + 2]! - z) * (bx * cy - by * cx);
  }
  let outer = 0;
  for (let root = 1; root < roots; ++root) {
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
  if (faces[outer] === count && used === owners.length)
    return loose.length ? { ...surface, notes: [...surface.notes, ...loose] } : surface;
  places.fill(-1);
  for (let root = 0; root < roots; ++root)
    if (faces[root] && root !== outer) loose.push({
      node: surface.parts[owners[indices[3 * root]!]!]!, contract: "one piece of skin",
      // A tetrahedron over a triangle holds a sixth of its triple product.
      detail: `A ${volumes[root]! < 0 ? "cavity" : "loose piece"} of ${faces[root]} triangles and ${
        Math.abs(volumes[root]! / 6 * 1e9).toFixed(3)} cubic millimetres is left out at ${
        [0, 1, 2].map((axis) => p[3 * indices[3 * root]! + axis]!.toFixed(4)).join(", ")} metres.`,
    });
  const kept: number[] = [];
  const retained = new Uint32Array(3 * faces[outer]!);
  let write = 0;
  for (let t = 0; t < count; ++t) {
    if (sheets !== 1 && parent[t] !== outer) continue;
    for (let i = 3 * t; i < 3 * t + 3; ++i) {
      const vertex = indices[i]!;
      places[vertex] = 0;
      retained[write++] = vertex;
    }
  }
  for (let v = 0; v < owners.length; ++v)
    if (places[v] === 0) places[v] = kept.push(v) - 1;
  const pick = (source: Float64Array, width: number): Float64Array =>
    Float64Array.from(
      { length: width * kept.length },
      (_, i) => source[width * kept[Math.floor(i / width)]! + i % width]!,
    );
  for (let i = 0; i < retained.length; ++i) retained[i] = places[retained[i]!]!;
  return {
    ...surface,
    notes: [...surface.notes, ...loose],
    positions: pick(p, 3),
    ...(normals && { normals: pick(normals, 3) }),
    charts: pick(charts, 2),
    owners: Int32Array.from(kept, (v) => owners[v]!),
    indices: retained,
  };
}
