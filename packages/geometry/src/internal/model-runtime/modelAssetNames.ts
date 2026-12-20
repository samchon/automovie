import { materialTextureSlots } from "../model-validation/materialTextureSlots";
import type { IModelInput } from "./IModelInput";

/** Project textures are resolved after model-local images. Reserve their names before nesting. */
export function modelAssetNames(input: IModelInput): {
  materialIds: Set<string>; imageIds: Set<string>;
} {
  const materialIds = new Set(input.materials.map((item) => item.id));
  const imageIds = new Set(input.images.map((item) => item.id));
  if (materialIds.size !== input.materials.length || imageIds.size !== input.images.length)
    throw new RangeError("Duplicate material or image name");
  for (const { id, material, texture, opacity } of input.parts) {
    if (material !== undefined && !materialIds.has(material))
      throw new RangeError(`Missing material ${material}`);
    if (texture && (!imageIds.has(texture.image) || material !== undefined || (opacity ?? 1) !== 1 ||
        !((texture.cutoff ?? 0.5) >= 0 && (texture.cutoff ?? 0.5) <= 1)))
      throw new RangeError(`Invalid embedded image or alpha cutoff on ${id}`);
  }
  if (!input.assemblies) return { materialIds, imageIds };
  const local = new Set(imageIds);
  for (const material of input.materials)
    for (const { reference } of materialTextureSlots(material)) imageIds.add(reference.asset);
  for (const { model } of new Set(Object.values(input.assemblies))) {
    const owned = new Set(model.images.map((item) => item.id));
    for (const material of model.materials)
      for (const { reference } of materialTextureSlots(material)) {
        if (owned.has(reference.asset)) continue;
        if (local.has(reference.asset))
          throw new RangeError(`Parent image shadows project texture ${reference.asset}`);
        imageIds.add(reference.asset);
      }
  }
  return { materialIds, imageIds };
}
