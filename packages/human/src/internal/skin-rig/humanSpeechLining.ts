import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { pickHumanMouthLining } from "./pickHumanMouthLining";

/**
 * Gather the oral triangles and their skin for the isolated contact solves.
 * Only the jaw corrective and speech targets can move this sheet there.
 * Reindex the sparse deltas before skinning, without posing the whole body.
 */
export function humanSpeechLining(
  prepared: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "owners"
  >,
): IAutoMovieMesh {
  const { indices, vertices }: ReturnType<typeof pickHumanMouthLining> =
    pickHumanMouthLining(prepared);
  const body: IAutoMovieMesh = prepared.bodyMesh;
  const bodyPositions: ArrayLike<number> =
    readPreparedMeshBuffers(body)?.positions ?? body.positions;
  const local: Int32Array = new Int32Array(bodyPositions.length / 3).fill(-1);
  for (let i: number = 0; i < vertices.length; ++i) local[vertices[i]!] = i;
  function gather(values: ArrayLike<number>, stride: number): number[] {
    const result: number[] = new Array(vertices.length * stride);
    for (let i: number = 0; i < vertices.length; ++i) {
      const src: number = stride * vertices[i]!;
      const dst: number = stride * i;
      for (let k: number = 0; k < stride; ++k)
        result[dst +
        k] = values[src +
        k]!;
    }
    return result;
  }
  const targets: IAutoMovieMeshMorphTarget[] = [];
  for (const target of body.targets ?? []) {
    if (
      target.name !== "jaw_open_corrective" &&
      !target.name.startsWith("viseme_")
    )
      continue;
    const sparse: readonly number[] | Uint32Array | undefined = target.indices ??
      undefined;
    let positions: number[];
    if (sparse === undefined) positions = gather(target.positions, 3);
    else {
      positions = new Array(3 * vertices.length).fill(0);
      const tPos: readonly number[] | Float32Array = target.positions;
      for (let j: number = 0; j < sparse.length; ++j) {
        const i: number = local[sparse[j]!]!;
        if (i >= 0) {
          const dst: number = 3 * i;
          const src: number = 3 * j;
          positions[dst] = tPos[src]!;
          positions[dst + 1] = tPos[src + 1]!;
          positions[dst + 2] = tPos[src + 2]!;
        }
      }
    }
    targets.push({
      name: target.name,
      positions,
      normals: null,
      driver: target.driver ?? null,
    });
  }
  const stride: number =
    body.skin!.influences ??
    (bodyPositions.length > 0
      ? body.skin!.boneIndices.length / (bodyPositions.length / 3)
      : 4);
  return {
    indices,
    positions: gather(bodyPositions, 3),
    normals: null,
    uvs: null,
    targets,
    skin: {
      ...body.skin!,
      weights: gather(body.skin!.weights, stride),
      boneIndices: gather(body.skin!.boneIndices, stride),
    },
  };
}
