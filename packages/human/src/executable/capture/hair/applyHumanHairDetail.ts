import type { IAutoMovieRenderStrandsObject } from "@automovie/render";
import type * as THREE from "three";

import { readHumanHairDetail } from "../../../internal/scalp-hair";
import { detailHumanHair } from "./detailHumanHair";

/**
 * Set both the ribbon morph and the strand width on the cut now in a shared mesh.
 *
 * @param mesh Mesh holding the current cut.
 * @param strands Strand pass sharing the mesh.
 * @param guides Full number of guides.
 * @param layered Whether the cut also has locks, so its strands stay at full detail.
 * @param distance Camera distance in metres, or null for full detail.
 * @returns Additional resident morph bytes.
 */
export function applyHumanHairDetail(
  mesh: THREE.Mesh,
  strands: Pick<IAutoMovieRenderStrandsObject, "width">,
  guides: number,
  layered: boolean,
  distance: number | null,
): number {
  const { geometry } = mesh;
  const { density, width } = layered || distance === null
    ? { density: 1, width: 1 }
    : readHumanHairDetail(distance);
  strands.width = width;
  let bytes = 0;
  if (geometry.morphAttributes.position === undefined) {
    if (density === 1) {
      // Three leaves the preceding dictionary in place for a mesh without targets.
      delete mesh.morphTargetInfluences;
      delete mesh.morphTargetDictionary;
      return 0;
    }
    // This displacement is relative to the uploaded float32 corners. The strand
    // shader's offset uses the unrounded authoring positions.
    detailHumanHair(geometry);
    bytes = geometry.morphAttributes.position![0]!.array.byteLength;
  }
  geometry.setDrawRange(0, Math.max(1, Math.floor(density * guides)) * geometry.index!.count / guides);
  mesh.updateMorphTargets();
  mesh.morphTargetInfluences![0] = width - 1;
  return bytes;
}
