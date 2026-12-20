import type { IAutoMovieMaterial, IAutoMovieModelElement } from "@automovie/interface";

import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";

export function modelMaterial(element: IAutoMovieModelElement, materials: IAutoMovieMaterial[]): string {
  if (element.material !== undefined) {
    if (!materials.some((m: IAutoMovieMaterial): boolean => m.id === element.material))
      throw new RangeError(`Missing material ${element.material}`);
    return element.material;
  }
  const opacity: number = element.opacity ?? 1;
  const roughness: number = element.roughness ?? 0.8;
  if (!(opacity >= 0 && opacity <= 1 && roughness >= 0 && roughness <= 1))
    throw new RangeError(`Invalid appearance for ${element.id}`);
  let id: string = element.id;
  while (materials.some((m: IAutoMovieMaterial): boolean => m.id === id)) id = "#" + id;
  materials.push({
    id, name: element.id, baseColor: srgbHexToLinearColor(element.color ?? "#808080"),
    metallic: 0, roughness, emissive: null, opacity,
    baseColorTexture: element.texture?.image ?? null,
    ...(element.texture?.cutoff !== undefined ? { alphaMode: "mask" as const, alphaCutoff: element.texture.cutoff }
      : opacity < 1 ? { alphaMode: "blend" as const } : {}),
  });
  return id;
}
