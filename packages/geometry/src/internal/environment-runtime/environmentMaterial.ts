import type {
  IAutoMovieEnvironmentFinish,
  IAutoMovieMaterial,
} from "@automovie/interface";

import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";
import { physicalMaterial } from "../physical-material/physicalMaterial";

export function environmentMaterial(
  id: string,
  finish: IAutoMovieEnvironmentFinish,
): IAutoMovieMaterial {
  const look = finish.material === undefined
    ? undefined
    : physicalMaterial(finish.material).appearance;
  return {
    id,
    name: id,
    baseColor: srgbHexToLinearColor(finish.color),
    metallic: finish.metallic ?? look?.metallic ?? 0,
    roughness: finish.roughness ?? look?.roughness ?? UNSTATED_LOOK.roughness,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
  };
}
