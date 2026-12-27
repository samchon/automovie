import type {
  AutoMovieTextureBinding,
  IAutoMovieImage,
  IAutoMovieMaterial,
} from "@automovie/interface";

import { OWN_SLOTS } from "../model-validation/OWN_SLOTS";
import { copyPlainContent } from "../plain-content/copyPlainContent";
import type { IModelRecord } from "./IModelRecord";

/** Keep references to project assets intact while scoping every child-owned image and material. */
export function nestedMaterials(
  owner: string, child: IModelRecord, { images, materials, imageIds, materialIds }: {
    images: IAutoMovieImage[]; materials: IAutoMovieMaterial[]; imageIds: Set<string>; materialIds: Set<string>;
  },
): (material: string | null) => string | null {
  const assets = new Map<string, string>();
  const table = new Map<string, string>();
  for (const image of child.model.images) {
    const id = unique(image.id, imageIds);
    assets.set(image.id, id);
    images.push({ ...image, id });
  }
  for (const original of child.model.materials) {
    const value = copyPlainContent(original);
    value.id = unique(original.id, materialIds);
    table.set(original.id, value.id);
    for (const { field: key } of OWN_SLOTS) {
      const slot = value[key];
      if (slot !== null && slot !== undefined) value[key] = texture(slot);
    }
    if (value.anisotropy?.texture)
      value.anisotropy.texture = texture(value.anisotropy.texture);
    if (value.illustration?.matcap !== undefined) {
      const image: string = value.illustration.matcap;
      value.illustration.matcap = assets.get(image) ?? image;
    }
    for (const overlay of value.overlays ?? []) {
      overlay.baseColorTexture = texture(overlay.baseColorTexture);
      if (overlay.normalTexture)
        overlay.normalTexture = texture(overlay.normalTexture);
    }
    materials.push(value);
  }
  return (name: string | null): string | null => {
    if (name === null) return null;
    const id = table.get(name);
    if (id === undefined)
      throw new RangeError(`Unknown child material ${name}`);
    return id;
  };

  function texture(slot: AutoMovieTextureBinding): AutoMovieTextureBinding {
    if (typeof slot === "string") return assets.get(slot) ?? slot;
    return { ...slot, asset: assets.get(slot.asset) ?? slot.asset };
  }

  function unique(name: string, ids: Set<string>): string {
    let id = JSON.stringify([owner, name]);
    while (ids.has(id)) id = "#" + id;
    ids.add(id);
    return id;
  }
}
