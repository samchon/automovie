import type {
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import { materialTextureSlots } from "../model-validation/materialTextureSlots";

/**
 * List the coordinate sets that a material reads, each with the greatest number of
 * image turns that one of its images makes over one unit of the set.
 *
 * An anisotropic lobe takes its direction from set zero and so reads it without an image.
 */
export function listImageTurns(
  material: IAutoMovieMaterial,
): ReadonlyMap<number, number> {
  const turns: Map<number, number> = new Map();
  if (material.anisotropy !== undefined) turns.set(0, 1);
  for (const { reference } of materialTextureSlots(material)) {
    const scale: IAutoMovieTextureReference.IScale | undefined = reference.transform?.scale;
    const most: number =
      scale === undefined ? 1 : Math.max(Math.abs(scale.x), Math.abs(scale.y));
    turns.set(reference.texCoord, Math.max(turns.get(reference.texCoord) ?? 0, most));
  }
  return turns;
}
