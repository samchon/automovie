import type { IAutoMovieMaterial } from "@automovie/interface";

import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";

/** The neutral look of a part without a material, in linear RGB. */
export function defaultRenderMaterial(): Pick<IAutoMovieMaterial, "baseColor" | "metallic" | "roughness"> {
  return {
    baseColor: { ...srgbHexToLinearColor(UNSTATED_LOOK.color), a: null },
    metallic: 0,
    roughness: UNSTATED_LOOK.roughness,
  };
}
