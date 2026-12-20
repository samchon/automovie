import type { IAutoMovieEnvironmentFinish, IAutoMovieMaterial } from "@automovie/interface";
import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";

export function environmentMaterial(id: string, finish: IAutoMovieEnvironmentFinish): IAutoMovieMaterial {
  return { id, name: id, baseColor: srgbHexToLinearColor(finish.color),
    metallic: finish.metallic ?? 0, roughness: finish.roughness ?? 0.8, emissive: null,
    opacity: 1, baseColorTexture: null };
}
