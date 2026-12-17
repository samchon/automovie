import type { IAutoMovieGarmentWearer } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { fitSkirt } from "./fitSkirt";
import { skirtError } from "./skirtError";

/** Narrow the public contract only after the independent skin load audit. */
export function wearSkirt(
  cut: Skirt.ICut,
  support: Skirt.ISupport & { wearer: IAutoMovieGarmentWearer },
  settings: Skirt.ISpringCloth | Skirt.IMaterialSettings,
): Skirt.Result<Skirt.IWorn> {
  const result: Skirt.Result<Skirt.IFit> = fitSkirt(
    cut,
    support,
    settings,
    true,
  );
  if (!result.success) return result;
  const { skin } = result.value;
  if (skin?.status !== "balanced")
    return { success: false, value: null, errors: [skirtError("skin", skin, "verified skin support")] };
  return {
    success: true,
    value: { ...result.value, skin: { ...skin, status: skin.status } },
  };
}
