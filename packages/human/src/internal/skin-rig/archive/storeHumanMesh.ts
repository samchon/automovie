import type { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanStoredMesh } from "./IHumanStoredMesh";
import { skinShapeSteps } from "./skinShapeSteps";
import { storeHumanSkinCorrectives } from "./storeHumanSkinCorrectives";
import { storeHumanSkinRows } from "./storeHumanSkinRows";

/**
 * Give the stored form of a mesh, and state what the preparation made of the numbers
 * of its arrays. What a shape reads of the rig is stated again with the rig.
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
    ...(rest.targets && { targets: rest.targets.map(({ weight: _weight, ...target }) => target) }),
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
  if (physicalVertices !== undefined)
    stored.physicalVertices = {
      sources: physicalVertices.sources,
      vertices: Int32Array.from(physicalVertices.vertices, (source) => source ?? -1),
    };
  return stored;
}
