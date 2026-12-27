import type { IAutoMovieModelPart } from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import type { IModelImages } from "./IModelImages";
import type { IModelPiece } from "./IModelPiece";

/** Reflect replaced drawings and carry across the clear cells of whole surfaces. */
export function mirrorDrawings(
  images: IModelImages, pieces: readonly IModelPiece[], parts: IAutoMovieModelPart[],
): void {
  const bySource = new Map<string, number[]>();
  const indices = new Map(parts.map(({ id }, i) => [id, i]));
  for (const { part, element } of pieces) {
    let group = bySource.get(element.id);
    if (!group) bySource.set(element.id, (group = []));
    group.push(indices.get(part.id)!);
  }
  const originals = new Map(pieces.map(({ part }) => [part.id, part]));
  for (const [id, { of }] of images.parts) {
    const source = bySource.get(of);
    const target = bySource.get(id);
    if (!source || !target) continue;
    for (const [i, index] of target.entries()) {
      const image = parts[index]!;
      const other = parts[source[i]!]!;
      const original = originals.get(other.id)!;
      if (other === original || image !== originals.get(image.id)) continue;
      const geometry = other.geometry;
      parts[index] = {
        ...image,
        ...(other.material !== original.material && { material: other.material }),
        ...(geometry !== original.geometry && geometry.type === "mesh" && {
          geometry: { type: "mesh", mesh: transformMesh(geometry.mesh, { scale: { x: -1, y: 1, z: 1 } }) },
        }),
      };
    }
  }
}
