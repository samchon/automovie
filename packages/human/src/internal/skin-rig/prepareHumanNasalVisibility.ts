import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

/**
 * Estimate diffuse visibility inside each nasal passage from the actual
 * aperture in the rest skin. The first ring of adjoining skin bounds the
 * opening. Each mixed triangle with one lining vertex contributes its
 * opposite edge, so the rim needs neither angular sorting nor a fitted axis.
 *
 * Project the rim onto the unit sphere about each lining sample. By Stokes'
 * theorem the vector area is half the integral of r cross dr. On a great
 * circle edge that is half its angle times its unit plane normal. Project
 * onto the wall normal and divide by the area of the unit disk. This treats
 * the bore as convex and ignores indirect light from the other wall.
 */
export function prepareHumanNasalVisibility(
  mesh: IAutoMovieConstructionRealization.IMesh,
  normals: readonly number[],
  colors: number[] | null,
): number[] | null {
  const { owners, positions, coordinates, indices } = mesh;
  const nasal = new Set([
    "nostril",
    "nostril.mirror",
    "nose.nostril.left",
    "nose.nostril.right",
  ]);
  const passages = owners.map((name): {
    wall: number[];
    rim: [number, number][];
  } | undefined => nasal.has(name)
    ? { wall: [], rim: [] }
    : undefined);
  if (!passages.some(Boolean)) return colors;
  function point(v: number): AutoMovieVector3Tuple {
    return [positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!];
  }
  for (let v = 0; v < positions.length / 3; ++v)
    passages[coordinates[3 * v]!]?.wall.push(v);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    const p = passages[coordinates[3 * a]!];
    const q = passages[coordinates[3 * b]!];
    const r = passages[coordinates[3 * c]!];
    if (p && !q && !r) p.rim.push([b, c]);
    if (q && !r && !p) q.rim.push([c, a]);
    if (r && !p && !q) r.rim.push([a, b]);
  }
  for (const passage of passages) {
    if (!passage?.rim.length) continue;
    const rim = passage.rim.map(([a, b]) => [point(a), point(b)] as const);
    colors ??= new Array<number>(positions.length).fill(1);
    for (const v of passage.wall) {
      const origin = point(v);
      const normal: AutoMovieVector3Tuple = [
        normals[3 * v]!,
        normals[3 * v + 1]!,
        normals[3 * v + 2]!,
      ];
      let area = 0;
      for (const [start, end] of rim) {
        const a = Vector.sub(start, origin);
        const b = Vector.sub(end, origin);
        const axis = Vector.cross(a, b);
        const sine = Vector.norm(axis);
        if (sine === 0) continue;
        area +=
          Vector.dot(normal, axis) * Math.atan2(sine, Vector.dot(a, b)) / sine;
      }
      const visibility = Math.min(1, Math.abs(area) / (2 * Math.PI));
      for (let k = 0; k < 3; ++k) colors[3 * v + k]! *= visibility;
    }
  }
  return colors;
}
