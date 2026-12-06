import type {
  AutoMovieTextureBinding,
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
  IAutoMovieMaterialTextureSlotsMaterialTextureSlot,
} from "@automovie/interface";

import { AutoMovieEngineRenderTexture } from "../../render/AutoMovieEngineRenderTexture";
import { OWN_SLOTS } from "./OWN_SLOTS";

/**
 * Enumerate present baseColor, metalRough, normal, detailNormal, occlusion,
 * emissive and thickness bindings, the anisotropy direction binding, then
 * overlay color/normal bindings, carrying exact suffixes and decoding
 * intent.
 */
export function materialTextureSlots(
  material: IAutoMovieMaterial,
): IAutoMovieMaterialTextureSlotsMaterialTextureSlot[] {
  const slots: IAutoMovieMaterialTextureSlotsMaterialTextureSlot[] = [];
  // The one place a bare id meets its slot, so the one place it is normalized.
  function add(
    path: string,
    binding: AutoMovieTextureBinding | null | undefined,
    colorSpace: "srgb" | "linear",
  ): void {
    if (binding !== null && binding !== undefined)
      slots.push({
        path,
        reference: AutoMovieEngineRenderTexture.normalizeBinding(binding, colorSpace),
        colorSpace,
      });
  }
  for (const slot of OWN_SLOTS)
    add(`.${slot.field}`, material[slot.field], slot.colorSpace);
  if (material.anisotropy !== undefined)
    add(".anisotropy.texture", material.anisotropy.texture, "linear");
  material.overlays?.forEach(
    (overlay: IAutoMovieMaterialOverlay, index: number): void => {
      add(
        `.overlays[${index}].baseColorTexture`,
        overlay.baseColorTexture,
        "srgb",
      );
      add(
        `.overlays[${index}].normalTexture`,
        overlay.normalTexture,
        "linear",
      );
    },
  );
  return slots;
}
