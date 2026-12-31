import {
  AutoMovieGeometryMeshTopologyOperations,
  type AutoMovieGeometryArrayArchiveOperations,
} from "@automovie/geometry";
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
  const { skin, physicalVertices } = mesh;
  // Overwrite the two packed fields in place in the document's key order.
  const stored: IHumanStoredMesh = {
    ...mesh,
    skin: null,
    physicalVertices: undefined,
  };
  const triples: AutoMovieGeometryArrayArchiveOperations.IForm = { stride: 3 };
  state(stored.positions, triples);
  state(stored.normals, { stride: 3, directions: true });
  state(stored.uvs, { stride: 2 });
  state(stored.colors, { stride: 3, steps: 255 });
  if (stored.targets?.length) {
    const offsets: AutoMovieGeometryArrayArchiveOperations.IForm = {
      stride: 3, steps: skinShapeSteps("positions"),
    };
    const changes: AutoMovieGeometryArrayArchiveOperations.IForm = {
      stride: 3, steps: skinShapeSteps("normals"),
    };
    for (const { positions, normals } of stored.targets) {
      state(positions, offsets);
      state(normals, changes);
    }
  }
  for (const { centres } of stored.contact?.regions ?? []) state(centres, triples);
  if (skin !== null) {
    const { boneIndices, weights, correctives, ...binding } = skin;
    const rows = storeHumanSkinRows(
      boneIndices,
      weights,
      binding.influences ?? 4,
    );
    state(rows.weights, { steps: 65535 });
    stored.skin = {
      ...binding,
      ...rows,
      ...(correctives && {
        correctives: storeHumanSkinCorrectives(
          correctives,
          stored.positions.length / 3,
        ),
      }),
    };
  }
  if (physicalVertices !== undefined) {
    // A few rows may reference points far apart in a compressed run. Keep
    // the original signed words for short references and the -1 sentinel.
    const { sources, vertices } = physicalVertices;
    if (vertices.length * 3 !== stored.positions.length)
      throw new Error("Missing physical rows for the stored mesh.");
    const count: number = AutoMovieGeometryMeshTopologyOperations.countPhysicalSources(sources)!;
    const wide: boolean = count > 0x80000000 &&
      vertices.some((row) => row !== null && row > 0x7fffffff);
    const packed: Int32Array | Float64Array = wide
      ? new Float64Array(vertices.length)
      : new Int32Array(vertices.length);
    for (let i: number = 0; i < vertices.length; ++i) {
      const row: number | null = vertices[i]!;
      if (row !== null && (!Number.isSafeInteger(row) || row < 0 || row >= count))
        throw new Error("Invalid physical source for the stored mesh.");
      packed[i] = row ?? -1;
    }
    stored.physicalVertices = { sources, vertices: packed };
  }
  return stored;
}
