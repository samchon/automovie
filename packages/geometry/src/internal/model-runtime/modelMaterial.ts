import type { IAutoMovieMaterial, IAutoMovieModelElement, IAutoMovieModelSubstance } from "@automovie/interface";

import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";

/** Publish a part's look, taking what the part leaves out from its surface's material. */
export function modelMaterial(
  element: IAutoMovieModelElement, materials: IAutoMovieMaterial[], ids: Set<string>,
  look?: IAutoMovieModelSubstance.IAppearance,
): string {
  if (element.material !== undefined) return element.material;
  const opacity: number = element.opacity ?? 1;
  const roughness: number = element.roughness ?? look?.roughness ?? UNSTATED_LOOK.roughness;
  const metallic: number = look?.metallic ?? 0;
  if (opacity < 0 || opacity > 1 || roughness < 0 || roughness > 1 || metallic < 0 || metallic > 1)
    throw new RangeError(`Invalid appearance for ${element.id}`);
  let id: string = element.id;
  while (ids.has(id)) id = "#" + id;
  ids.add(id);
  // The base colour multiplies an image, so one without a colour keeps its own.
  const blank: string = element.texture ? "#ffffff" : UNSTATED_LOOK.color;
  materials.push({
    id, name: element.id, baseColor: srgbHexToLinearColor(element.color ?? look?.color ?? blank),
    metallic, roughness, emissive: null, opacity,
    baseColorTexture: element.texture?.image ?? null,
    ...(element.texture ? { alphaMode: "mask" as const, alphaCutoff: element.texture.cutoff ?? 0.5 }
      : opacity < 1 ? { alphaMode: "blend" as const } : {}),
  });
  return id;
}
