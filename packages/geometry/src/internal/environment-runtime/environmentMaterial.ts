import type { IAutoMovieEnvironmentFinish, IAutoMovieMaterial } from "@automovie/interface";
import { physicalMaterial } from "../physical-material/physicalMaterial";
import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";

export function environmentMaterial(id: string, finish: IAutoMovieEnvironmentFinish): IAutoMovieMaterial {
  const look = finish.material === undefined ? undefined : physicalMaterial(finish.material).appearance;
  return { id, name: id, baseColor: srgbHexToLinearColor(finish.color),
    metallic: finish.metallic ?? look?.metallic ?? 0, roughness: finish.roughness ?? look?.roughness ?? 0.8, emissive: null,
    opacity: 1, baseColorTexture: null };
}
