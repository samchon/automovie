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
  const parent: Int32Array = Int32Array.from(owners, (_, v) => v);
  const find = (v: number): number => {
    while (parent[v] !== v) {
      const above: number = parent[parent[v]!]!;
      parent[v] = above;
      v = above;
    }
    return v;
  };
  for (let t = 0; t < indices.length; t += 3)
    for (const k of [1, 2]) parent[find(indices[t + k]!)] = find(indices[t]!);

  const volumes: Float64Array = new Float64Array(owners.length);
  const faces: Uint32Array = new Uint32Array(owners.length);
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [
      3 * indices[t]!,
      3 * indices[t + 1]!,
      3 * indices[t + 2]!,
    ];
    ++faces[find(indices[t]!)]!;
    volumes[find(indices[t]!)]! += p[a]! * (p[b +
      1]! * p[c +
      2]! -
      p[b +
      2]! * p[c +
      1]!)
      + p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!)
      + p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
  }
  const outer: number = volumes.reduce(
    (best, volume, root) => (volume > volumes[best]! ? root : best),
    0,
  );

  const kept: number[] = [];
  const places: Int32Array = new Int32Array(owners.length);
  for (let v = 0; v < owners.length; ++v)
    if (find(v) === outer) places[v] = kept.push(v) - 1;
  if (kept.length === owners.length) return surface;
  const loose: IAutoMovieConstructionDiagnostic[] = [];
  for (let root = 0; root < owners.length; ++root)
    if (faces[root] && root !== outer) loose.push({
      node: surface.parts[owners[root]!]!, contract: "one piece of skin",
      // A tetrahedron over a triangle holds a sixth of its triple product.
      detail: `A ${volumes[root]! < 0 ? "cavity" : "loose piece"} of ${faces[root]} triangles and ${
        Math.abs(volumes[root]! / 6 * 1e9).toFixed(3)} cubic millimetres is left out at ${
        [0, 1, 2].map((axis) => p[3 * root + axis]!.toFixed(4)).join(", ")} metres.`,
    });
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
    indices: indices.filter((_, i) => find(indices[i - i % 3]!) === outer).map(
      (v) => places[v]!,
    ),
  };
}
