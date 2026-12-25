import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairShade } from "./IHumanHairShade";
import type { coverHumanScalp } from "./coverHumanScalp";
import { fitHumanVertexField } from "./fitHumanVertexField";

/**
 * Give the vertex colours of a skin under a cut its hair's colour and shade.
 *
 * The scalp between the hairs, along a part and at the crown otherwise shows
 * as bright as a bare forehead. The hair's shade is finer than the triangles of
 * the neck, so its vertices take the values that draw it best between them. The share
 * of the skin that its hair covers takes the colour of the hair first.
 *
 * The shade is that of the rest pose, so it holds only where the skin moves with the hair.
 * Elsewhere, as on the neck, the drawing works it out for each pose.
 *
 * @param mesh Skin at rest, figure metres, its vertices in any order. Without
 *   normals its faces give them. Copies of a vertex along a seam take one value.
 * @param reach Light that the cut leaves for a point of the skin.
 * @param rides Share of a vertex that moves with the hair, zero to one.
 * @param dye Share of the skin that hair covers and three factors of its colour, or
 *   omitted to leave the colour of the skin.
 * @returns Three factors per vertex.
 */
export function shadeHumanScalp(
  mesh: Pick<IAutoMovieMesh, "colors" | "indices" | "normals" | "physicalVertices" | "positions">,
  reach: IHumanHairShade["reach"],
  rides: (vertex: number) => number,
  dye?: { readonly cover: ReturnType<typeof coverHumanScalp>; readonly factors: readonly [number, number, number] },
): number[] {
  const { colors, positions }: typeof mesh = mesh;
  const count: number = positions.length / 3;
  const indices: ArrayLike<number> = mesh.indices ??
    Uint32Array.from({ length: count }, (
    _: unknown,
    v: number,
  ): number => v);
  const normals: ArrayLike<number> = mesh.normals ??
    sumFaceNormals(positions, indices);
  // The first copy of every vertex stands for all of them.
  const { vertices }: ReturnType<typeof AutoMovieGeometryMath.resolveMeshPhysicalVertices> =
    AutoMovieGeometryMath.resolveMeshPhysicalVertices(mesh);
  const first: Map<number, number> = new Map();
  const leader: Uint32Array = Uint32Array.from(
    { length: count },
    (_: unknown, v: number): number => {
      const known: number | undefined = first.get(vertices[v]!);
      if (known !== undefined) return known;
      first.set(vertices[v]!, v);
      return v;
    },
  );
  const fit = (field: IHumanHairShade["reach"]): Float64Array => fitHumanVertexField(
    positions,
    Uint32Array.from(indices, (v: number): number => leader[v]!),
    SPACING,
    (triangle: number, a: number, b: number, c: number): number => {
      const i: number = 3 * indices[3 * triangle]!;
      const j: number = 3 * indices[3 * triangle + 1]!;
      const k: number = 3 * indices[3 * triangle + 2]!;
      const read = (from: ArrayLike<number>, axis: number): number =>
        a * from[i + axis]! + b * from[j + axis]! + c * from[k + axis]!;
      const [x, y, z]: AutoMovieVector3Tuple = [read(normals, 0), read(normals, 1), read(normals, 2)];
      const size: number = Math.hypot(x, y, z) || 1;
      return field([read(positions, 0), read(positions, 1), read(positions, 2)], [x / size, y / size, z / size]);
    },
  );
  const dark: Float64Array = fit(
    (point: AutoMovieVector3Tuple, normal: AutoMovieVector3Tuple): number => 1 - reach(point, normal),
  );
  const dyed: Float64Array | null = dye === undefined ? null : fit(dye.cover);
  const out: number[] = new Array<number>(positions.length);
  for (let i: number = 0; i < out.length; ++i) {
    const v: number = leader[Math.floor(i / 3)]!;
    const own: number = colors?.[i] ?? 1;
    // A vertex colour may not exceed one, so light hair stays as bright as the skin allows.
    const mixed: number = dyed === null
      ? own
      : own + dyed[v]! * (Math.min(1, dye!.factors[i % 3]!) - own);
    out[i] = (1 - rides(v) * dark[v]!) * mixed;
  }
  return out;
}

/** Sum the faces around every vertex, each weighted by its area. */
function sumFaceNormals(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): Float64Array {
  const out: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c]: number[] = [0, 1, 2].map(
      (k: number): number => 3 * indices[i + k]!,
    );
    const [ux, uy, uz]: number[] = [0, 1, 2].map(
      (k: number): number => positions[b! + k]! - positions[a! + k]!,
    );
    const [vx, vy, vz]: number[] = [0, 1, 2].map(
      (k: number): number => positions[c! + k]! - positions[a! + k]!,
    );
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
