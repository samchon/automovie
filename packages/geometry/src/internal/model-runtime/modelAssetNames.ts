import type { IAutoMovieImage, IAutoMovieMaterial } from "@automovie/interface";

import { materialTextureSlots } from "../model-validation/materialTextureSlots";
import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";

/**
 * Project textures are resolved after model-local images. Reserve their names before nesting.
 * The first of two materials or images with one name stands.
 */
export function modelAssetNames(input: IModelInput, issues: ModelIssues): {
  materialIds: Set<string>; imageIds: Set<string>;
  materials: IAutoMovieMaterial[]; images: IAutoMovieImage[];
  /** The materials that the model states, which are all that a part can name. */
  stated: ReadonlySet<string>;
} {
  const materialIds: Set<string> = new Set();
  const imageIds: Set<string> = new Set();
  const materials = distinct("materials", input.materials, materialIds);
  const images = distinct("images", input.images, imageIds);
  const names = {
    materialIds,
    imageIds,
    materials,
    images,
    stated: new Set(materialIds),
  };
  if (!input.assemblies) return names;
  const local = new Set(imageIds);
  for (const material of input.materials)
    for (const { reference } of materialTextureSlots(material))
      imageIds.add(reference.asset);
  for (const { model } of new Set(Object.values(input.assemblies))) {
    const owned = new Set(model.images.map((item) => item.id));
    for (const material of model.materials)
      for (const { reference } of materialTextureSlots(material)) {
        if (owned.has(reference.asset)) continue;
        if (local.has(reference.asset))
          issues.tell("model.assembly", "duplicate", ["images"], `Parent image shadows project texture ${reference.asset}`,
            reference.asset);
        imageIds.add(reference.asset);
      }
  }
  return names;

  function distinct<T extends { readonly id: string }>(
    field: string,
    items: readonly T[],
    ids: Set<string>,
  ): T[] {
    return items.filter(({ id }, i) => {
      if (ids.has(id))
        issues.tell("model.assembly", "duplicate", [field, i, "id"], "Duplicate material or image name", id);
      return ids.size < ids.add(id).size;
    });
  }
}
