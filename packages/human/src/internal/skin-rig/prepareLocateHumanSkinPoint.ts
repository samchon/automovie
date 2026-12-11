import type {
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanSkinPoint,
} from "@automovie/interface";

/**
 * Prepare the locating of material coordinates on a skin's triangles.
 *
 * Each surface owner's chart lays its vertices out by station and phase; a
 * triangle whose corners all belong to one owner is a triangle of that chart.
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
  const { coordinates, indices } = mesh;
  const triangles: number[][] = mesh.owners.map((): number[] => []);
  for (let t: number = 0; t < indices.length / 3; ++t) {
    const owner: number = coordinates[3 * indices[3 * t]!]!;
    if (
      coordinates[3 * indices[3 * t + 1]!] === owner &&
      coordinates[3 * indices[3 * t + 2]!] === owner
    )
      triangles[owner]!.push(t);
  }
  const ownerIndex: Map<string, number> = new Map(
    mesh.owners.map((name: string, index: number): [string, number] => [name, index]),
  );
  const weights: [number, number, number] = [0, 0, 0];
  return (coord: IAutoMovieHumanMaterialCoordinate): IAutoMovieHumanSkinPoint => {
    const owner: number | undefined = ownerIndex.get(coord.owner);
    const own: number[] | undefined = owner === undefined ? undefined : triangles[owner];
    if (own === undefined || own.length === 0)
      throw new Error(
        `IAutoMovieHumanPreparedSkin.locate: no triangle of surface owner "${coord.owner}"`,
      );
    let best: IAutoMovieHumanSkinPoint | null = null;
    let nearest: number = Infinity;
    for (const t of own) {
      const a: number = indices[3 * t]!;
      const b: number = indices[3 * t + 1]!;
      const c: number = indices[3 * t + 2]!;
      const phase: number = coordinates[3 * a + 2]!;
      const ax: number = coordinates[3 * a + 1]!;
      const bx: number = coordinates[3 * b + 1]!;
      const cx: number = coordinates[3 * c + 1]!;
      const by: number = phase + wrap(coordinates[3 * b + 2]! - phase);
      const cy: number = phase + wrap(coordinates[3 * c + 2]! - phase);
      const px: number = coord.station;
      const py: number = phase + wrap(coord.phase - phase);
      closest(ax, phase, bx, by, cx, cy, px, py, weights);
      const dx: number = weights[0] * ax + weights[1] * bx + weights[2] * cx - px;
      const dy: number = weights[0] * phase + weights[1] * by + weights[2] * cy - py;
      const distance: number = dx * dx + dy * dy;
      if (distance < nearest) {
        nearest = distance;
        best = { vertices: [a, b, c], weights: [weights[0], weights[1], weights[2]] };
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
