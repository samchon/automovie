import type { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import { AutoMovieGeometryMeshTopologyOperations as Topology } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanStoredMesh } from "./IHumanStoredMesh";
import { skinShapeSteps } from "./skinShapeSteps";
import { storeHumanSkinCorrectives } from "./storeHumanSkinCorrectives";
import { storeHumanSkinRows } from "./storeHumanSkinRows";

/**
 * Give the stored form of a mesh, and state what the preparation made of the numbers
 * of its arrays.
 *
 * @param forms Takes the form of each array.
 */
export function storeHumanMesh(
  mesh: IAutoMovieMesh,
  forms: Map<ArrayBufferView, AutoMovieGeometryArrayArchiveOperations.IForm>,
): IHumanStoredMesh {
  const state = (
    array: unknown,
    form: AutoMovieGeometryArrayArchiveOperations.IForm,
  ): void => {
    if (ArrayBuffer.isView(array)) forms.set(array, form);
  };
  const { skin, physicalVertices, ...rest } = mesh;
  state(rest.positions, { stride: 3 });
  state(rest.normals, { stride: 3, directions: true });
  state(rest.uvs, { stride: 2 });
  state(rest.colors, { stride: 3, steps: 255 });
  for (const { positions, normals } of rest.targets ?? []) {
    state(positions, { stride: 3, steps: skinShapeSteps("positions") });
    state(normals, { stride: 3, steps: skinShapeSteps("normals") });
  }
  for (const { centres } of rest.contact?.regions ?? [])
    state(centres, { stride: 3 });
  const stored: IHumanStoredMesh = {
    ...mesh,
    ...rest,
    skin: null,
    physicalVertices: undefined,
  };
  if (skin !== null) {
    const { boneIndices, weights, correctives, ...binding } = skin;
    const rows = storeHumanSkinRows(boneIndices, weights, binding.influences ?? 4);
    state(rows.weights, { steps: 65535 });
    stored.skin = {
      ...binding,
      ...rows,
      ...(correctives && {
        correctives: storeHumanSkinCorrectives(
          correctives,
          rest.positions.length / 3,
        ),
      }),
    };
  }
  if (physicalVertices !== undefined) {
    // A few rows may reference points far apart in a compressed run. Keep
    // the original signed words for short references and the -1 sentinel.
    const { sources, vertices } = physicalVertices;
    if (vertices.length * 3 !== rest.positions.length)
      throw new Error("Missing physical rows for the stored mesh.");
    const count: number = Topology.countPhysicalSources(sources)!;
    let wide = false;
    for (const row of vertices) {
      if (row === null) continue;
      if (!Number.isSafeInteger(row) || row < 0 || row >= count)
        throw new Error("Invalid physical source for the stored mesh.");
      if (row > 0x7fffffff) wide = true;
    }
    stored.physicalVertices = {
      sources,
      vertices: wide
        ? Float64Array.from(vertices, (row) => row ?? -1)
        : Int32Array.from(vertices, (row) => row ?? -1),
    };
  }
  return stored;
}
