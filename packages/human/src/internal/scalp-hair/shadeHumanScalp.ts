import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieMesh } from "@automovie/interface";

import type { IHumanHairShade } from "./IHumanHairShade";
import { fitHumanVertexField } from "./fitHumanVertexField";

/**
 * Darken the vertex colours of a skin under a cut by the light its hair takes.
 *
 * The scalp between the hairs, along a part and at the crown otherwise shows
 * as bright as a bare forehead. The hair's shade is finer than the triangles of
 * the neck, so its vertices take the values that draw it best between them.
 *
 * @param mesh Skin at rest, figure metres, its vertices in any order. Without
 *   normals its faces give them. Copies of a vertex along a seam take one value.
 * @param reach Light that the cut leaves for a point of the skin.
 * @returns Three factors per vertex.
 */
export function shadeHumanScalp(
  mesh: Pick<IAutoMovieMesh, "colors" | "indices" | "normals" | "physicalVertices" | "positions">,
  reach: IHumanHairShade["reach"],
): number[] {
  const { colors, positions }: typeof mesh = mesh;
  const count: number = positions.length / 3;
  const indices: ArrayLike<number> = mesh.indices ?? Uint32Array.from({ length: count }, (_: unknown, v: number): number => v);
  const normals: ArrayLike<number> = mesh.normals ?? sumFaceNormals(positions, indices);
  // The first copy of every vertex stands for all of them.
  const { vertices }: ReturnType<typeof AutoMovieGeometryMath.resolveMeshPhysicalVertices> =
    AutoMovieGeometryMath.resolveMeshPhysicalVertices(mesh);
  const first: Map<number, number> = new Map();
  const leader: Uint32Array = Uint32Array.from({ length: count }, (_: unknown, v: number): number => {
    const known: number | undefined = first.get(vertices[v]!);
    if (known !== undefined) return known;
    first.set(vertices[v]!, v);
    return v;
  });
  const point: AutoMovieVector3Tuple = [0, 0, 0];
  const normal: AutoMovieVector3Tuple = [0, 0, 0];
  const dark: Float64Array = fitHumanVertexField(
    positions,
    Uint32Array.from(indices, (v: number): number => leader[v]!),
    SPACING,
    (triangle: number, a: number, b: number, c: number): number => {
      const i: number = 3 * indices[3 * triangle]!;
      const j: number = 3 * indices[3 * triangle + 1]!;
      const k: number = 3 * indices[3 * triangle + 2]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        point[axis] = a * positions[i + axis]! + b * positions[j + axis]! + c * positions[k + axis]!;
        normal[axis] = a * normals[i + axis]! + b * normals[j + axis]! + c * normals[k + axis]!;
      }
      const size: number = Math.hypot(...normal) || 1;
      for (let axis: number = 0; axis < 3; ++axis) normal[axis]! /= size;
      return 1 - reach(point, normal);
    },
  );
  const out: number[] = new Array<number>(positions.length);
  for (let i: number = 0; i < out.length; ++i)
    out[i] = (1 - dark[leader[Math.floor(i / 3)]!]!) * (colors?.[i] ?? 1);
  return out;
}

/** Sum the faces around every vertex, each weighted by its area. */
function sumFaceNormals(positions: ArrayLike<number>, indices: ArrayLike<number>): Float64Array {
  const out: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 3 * indices[i + k]!);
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

/** Half a cell of the grid that holds the hair, metres. */
const SPACING: number = 0.0025;
