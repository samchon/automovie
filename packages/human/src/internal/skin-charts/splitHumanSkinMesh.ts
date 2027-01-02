import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { carryHumanSkinCorrectives } from "./carryHumanSkinCorrectives";

/**
 * Give a prepared skin the vertices and texture coordinates of a split layout.
 *
 * Every attribute of a copy comes from its source vertex: position, normal,
 * weights, pose correction, contact region, physical identity and morph deltas.
 * The surface, its triangle order and its pose are therefore unchanged. The
 * prepared mesh is not written, and arrays keep the type they were prepared in.
 *
 * @param mesh The prepared skin.
 * @param unwrap Split layout whose first vertices are the prepared ones.
 * @param colors Linear RGB factors per vertex of the layout, replacing the mesh's own.
 */
export function splitHumanSkinMesh(
  mesh: IAutoMovieMesh,
  unwrap: { readonly sources: Int32Array } & Pick<IAutoMovieMesh, "indices" | "uvs"> & Partial<Pick<IAutoMovieMesh, "normals">>,
  colors: IAutoMovieMesh["colors"],
): IAutoMovieMesh {
  const { targets }: IAutoMovieMesh = mesh;
  const { sources }: typeof unwrap = unwrap;
  const positions: number[] | Float32Array = mesh.positions;
  const normals: number[] | Float32Array | null = mesh.normals;
  const relief: number[] | Float32Array | undefined = mesh.reliefWeights;
  const count: number = positions.length / 3;
  const row: Int32Array = new Int32Array(count).fill(-1);

  function target(morph: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget {
    const { indices, positions: deltas, normals: turns }: IAutoMovieMeshMorphTarget = morph;
    if (indices === undefined || indices === null)
      return {
        ...morph,
        positions: gatherRows(sources, deltas, 3),
        normals: turns === null ? null : gatherRows(sources, turns, 3),
      };
    for (let i: number = 0; i < indices.length; ++i) row[indices[i]!] = i;
    const extraVertices: number[] = [];
    const extraRows: number[] = [];
    for (let v: number = count; v < sources.length; ++v) {
      const from: number = row[sources[v]!]!;
      if (from < 0) continue;
      extraVertices.push(v);
      extraRows.push(from);
    }
    for (let i: number = 0; i < indices.length; ++i) row[indices[i]!] = -1;
    if (extraVertices.length === 0) return morph;
    const baseCount: number = indices.length;
    const totalCount: number = baseCount + extraVertices.length;
    function extend<T extends number[] | Float32Array>(values: T): T {
      if (Array.isArray(values)) {
        const out: number[] = new Array<number>(3 * totalCount);
        for (let i: number = 0; i < 3 * baseCount; ++i) out[i] = values[i]!;
        for (let i: number = 0; i < extraRows.length; ++i) {
          const dst: number = 3 * (baseCount + i);
          const src: number = 3 * extraRows[i]!;
          out[dst] = values[src]!;
          out[dst + 1] = values[src + 1]!;
          out[dst + 2] = values[src + 2]!;
        }
        return out as T;
      }
      const out: Float32Array = new Float32Array(3 * totalCount);
      out.set(values);
      for (let i: number = 0; i < extraRows.length; ++i) {
        const dst: number = 3 * (baseCount + i);
        const src: number = 3 * extraRows[i]!;
        out[dst] = values[src]!;
        out[dst + 1] = values[src + 1]!;
        out[dst + 2] = values[src + 2]!;
      }
      return out as T;
    }
    let nextIndices: number[] | Uint32Array;
    if (Array.isArray(indices)) {
      nextIndices = new Array<number>(totalCount);
      for (let i: number = 0; i < baseCount; ++i) nextIndices[i] = indices[i]!;
      for (let i: number = 0; i < extraVertices.length; ++i)
        nextIndices[baseCount + i] = extraVertices[i]!;
    } else {
      nextIndices = new Uint32Array(totalCount);
      nextIndices.set(indices);
      for (let i: number = 0; i < extraVertices.length; ++i)
        nextIndices[baseCount + i] = extraVertices[i]!;
    }
    return {
      ...morph,
      indices: nextIndices,
      positions: extend(deltas),
      normals: turns === null ? null : extend(turns),
    };
  }

  return {
    positions: gatherRows(sources, positions, 3),
    normals: unwrap.normals ?? (normals === null ? null : gatherRows(sources, normals, 3)),
    uvs: unwrap.uvs,
    ...(mesh.moreUvs === undefined ? {} : { moreUvs: mesh.moreUvs.map((set) => gatherRows(sources, set, 2)) }),
    colors,
    indices: unwrap.indices,
    ...(relief === undefined ? {} : { reliefWeights: gatherRows(sources, relief, 1) }),
    ...(mesh.physicalVertices === undefined ? {} : {
      physicalVertices: {
        sources: mesh.physicalVertices.sources,
        vertices: Array.from(
          sources, (v: number): number | null => mesh.physicalVertices!.vertices[v]!,
        ),
      },
    }),
    skin: mesh.skin === null ? null : {
      ...mesh.skin,
      boneIndices: gatherRows(sources, mesh.skin.boneIndices, mesh.skin.influences ?? 4),
      weights: gatherRows(sources, mesh.skin.weights, mesh.skin.influences ?? 4),
      ...(mesh.skin.correctives === undefined ? {} : {
        correctives: carryHumanSkinCorrectives(mesh.skin.correctives, sources),
      }),
    },
    ...(targets === undefined ? {} : { targets: targets.map(target) }),
    ...(mesh.contact === undefined ? {} : {
      contact: { ...mesh.contact, vertexRegions: gatherRows(sources, mesh.contact.vertexRegions, 1) },
    }),
  };
}

function gatherRows<T extends number[] | Float32Array | Uint16Array | Int8Array>(
  sources: Int32Array,
  values: T,
  stride: number,
): T {
  const out: T = (Array.isArray(values)
    ? new Array<number>(stride * sources.length)
    : new (values.constructor as new (length: number) => T)(stride * sources.length)) as T;
  for (let i: number = 0; i < sources.length; ++i) {
    const from: number = stride * sources[i]!;
    const to: number = stride * i;
    for (let k: number = 0; k < stride; ++k) out[to + k] = values[from + k]!;
  }
  return out;
}
