import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "../skin-rig/archive/attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanSkinUnwrap } from "./IHumanSkinUnwrap";
import { carryHumanSkinCorrectives } from "./carryHumanSkinCorrectives";

/**
 * Give a prepared skin the vertices and texture coordinates of its unwrapping.
 *
 * Every attribute of a copy comes from its source vertex: position, normal,
 * weights, pose correction, contact region, physical identity and morph deltas. The surface, its
 * triangle order and its pose are therefore unchanged. The prepared mesh is not
 * written, and arrays keep the type they were prepared in.
 *
 * @param mesh The prepared skin.
 * @param unwrap Its layout, whose first vertices are the prepared ones.
 * @param colors Linear RGB factors per prepared vertex, replacing the mesh's own.
 */
export function splitHumanSkinMesh(
  mesh: IAutoMovieMesh,
  unwrap: Pick<IHumanSkinUnwrap, "sources" | "indices" | "uvs">,
  colors: Float32Array,
): IAutoMovieMesh {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    mesh,
  );
  const { sources }: typeof unwrap = unwrap;
  const positions: number[] | Float32Array = buffers?.positions ??
    mesh.positions;
  const normals: number[] | Float32Array | null = buffers?.normals ??
    mesh.normals;
  const relief: number[] | Float32Array | undefined = buffers?.reliefWeights ??
    mesh.reliefWeights;
  const count: number = positions.length / 3;
  const row: Int32Array = new Int32Array(count).fill(-1);

  function gather<T extends number[] | Float32Array | Uint16Array | Int8Array>(
    values: T,
    stride: number,
  ): T {
    const out: T = (Array.isArray(values)
      ? new Array<number>(stride * sources.length)
      : new (values.constructor as new (length: number) => T)(
          stride * sources.length,
        )) as T;
    if (stride === 3) {
      for (
        let v: number = 0, dst: number = 0;
        v < sources.length;
        ++v, dst += 3
      ) {
        const src: number = 3 * sources[v]!;
        out[dst] = values[src]!;
        out[dst + 1] = values[src + 1]!;
        out[dst + 2] = values[src + 2]!;
      }
    } else if (stride === 1) {
      for (let v: number = 0; v < sources.length; ++v)
        out[v] = values[sources[v]!]!;
    } else {
      for (let v: number = 0; v < sources.length; ++v) {
        const dst: number = stride * v;
        const src: number = stride * sources[v]!;
        for (let k: number = 0; k < stride; ++k)
          out[dst + k] = values[src + k]!;
      }
    }
    return out;
  }

  function target(morph: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget {
    const { indices, positions: deltas, normals: turns }: IAutoMovieMeshMorphTarget = morph;
    if (indices === undefined || indices === null)
      return {
        ...morph, positions: gather(deltas, 3), normals: turns === null ? null : gather(turns, 3),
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

  const placed: number[] | Float32Array = gather(positions, 3);
  const turned: number[] | Float32Array | null = normals === null
    ? null
    : gather(normals, 3);
  const scaled: number[] | Float32Array | undefined =
    relief === undefined ? undefined : gather(relief, 1);
  const split: IAutoMovieMesh = {
    positions: Array.isArray(placed) ? placed : [],
    normals: Array.isArray(turned) ? turned : null,
    uvs: null,
    indices: null,
    ...(Array.isArray(scaled) ? { reliefWeights: scaled } : {}),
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
      boneIndices: gather(mesh.skin.boneIndices, mesh.skin.influences ?? 4),
      weights: gather(mesh.skin.weights, mesh.skin.influences ?? 4),
      ...(mesh.skin.correctives === undefined ? {} : {
        correctives: carryHumanSkinCorrectives(mesh.skin.correctives, sources),
      }),
    },
    ...(mesh.targets === undefined ? {} : { targets: mesh.targets.map(target) }),
    ...(mesh.contact === undefined ? {} : {
      contact: { ...mesh.contact, vertexRegions: gather(mesh.contact.vertexRegions, 1) },
    }),
  };
  attachPreparedMeshBuffers(split, {
    ...(placed instanceof Float32Array ? { positions: placed } : {}),
    ...(turned instanceof Float32Array ? { normals: turned } : {}),
    ...(scaled instanceof Float32Array ? { reliefWeights: scaled } : {}),
    uvs: unwrap.uvs,
    colors: gather(colors, 3),
    indices: unwrap.indices,
  });
  return split;
}
