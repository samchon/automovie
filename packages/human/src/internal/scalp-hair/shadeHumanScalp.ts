import type { AutoMovieVector3Tuple, IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairShade } from "./IHumanHairShade";

/**
 * Darken the vertex colours of a skin under a cut by the light its hair takes.
 *
 * The scalp between the hairs, along a part and at the crown otherwise shows
 * as bright as a bare forehead.
 *
 * @param mesh Skin at rest, figure metres, its vertices in any order. Without
 *   normals its faces give them.
 * @param reach Light that the cut leaves for a point of the skin.
 * @returns Three factors per vertex.
 */
export function shadeHumanScalp(
  mesh: Pick<IAutoMovieMesh, "colors" | "indices" | "normals" | "positions">,
  reach: IHumanHairShade["reach"],
): number[] {
  const { colors, positions }: typeof mesh = mesh;
  const normals: ArrayLike<number> = mesh.normals ?? sumFaceNormals(positions, mesh.indices);
  const out: number[] = new Array<number>(positions.length);
  for (let v: number = 0; v < positions.length; v += 3) {
    const [x, y, z]: AutoMovieVector3Tuple = [normals[v]!, normals[v + 1]!, normals[v + 2]!];
    const size: number = Math.hypot(x, y, z) || 1;
    const light: number = reach(
      [positions[v]!, positions[v + 1]!, positions[v + 2]!], [x / size, y / size, z / size],
    );
    for (let c: number = 0; c < 3; ++c) out[v + c] = light * (colors?.[v + c] ?? 1);
  }
  return out;
}

/** Sum the faces around every vertex, each weighted by its area. */
function sumFaceNormals(positions: ArrayLike<number>, indices: ArrayLike<number> | null): Float64Array {
  const out: Float64Array = new Float64Array(positions.length);
  const corners: number = indices?.length ?? positions.length / 3;
  for (let i: number = 0; i < corners; i += 3) {
    const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 3 * (indices?.[i + k] ?? i + k));
    const [ux, uy, uz]: number[] = [0, 1, 2].map((k: number): number => positions[b! + k]! - positions[a! + k]!);
    const [vx, vy, vz]: number[] = [0, 1, 2].map((k: number): number => positions[c! + k]! - positions[a! + k]!);
    for (const vertex of [a!, b!, c!]) {
      out[vertex]! += uy! * vz! - uz! * vy!;
      out[vertex + 1]! += uz! * vx! - ux! * vz!;
      out[vertex + 2]! += ux! * vy! - uy! * vx!;
    }
  }
  return out;
}
