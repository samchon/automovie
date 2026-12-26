import type { IAutoMovieMaterial } from "@automovie/interface";

import { AutoMovieGeometryRenderTexture } from "../../render/AutoMovieGeometryRenderTexture";
import type { IMaterialTextureSlot } from "./IMaterialTextureSlot";
import { materialTextureSlots } from "./materialTextureSlots";

/**
 * All image identities for model assembly and asset validation. A MatCap
 * uses a view normal, so UV, physical scale and glTF readers continue to
 * enumerate only the surface textures in materialTextureSlots.
 */
export function materialImageSlots(
  material: IAutoMovieMaterial,
): IMaterialTextureSlot[] {
  const slots: IMaterialTextureSlot[] = materialTextureSlots(material);
  const image: string | undefined = material.illustration?.matcap;
  if (image !== undefined)
    slots.push({
      path: ".illustration.matcap",
      reference: AutoMovieGeometryRenderTexture.normalizeBinding(image, "srgb"),
      colorSpace: "srgb",
    });
  return slots;
}
