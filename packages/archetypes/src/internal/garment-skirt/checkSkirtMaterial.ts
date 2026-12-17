import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { skirtError } from "./skirtError";

/** A static fit and every subsequent step must describe the same kind of cloth. */
export function checkSkirtMaterial(
  cut: Skirt.ICut,
  settings: Skirt.IMaterialSettings,
  clearance: number,
): IAutoMovieArchetypeError[] {
  const errors: IAutoMovieArchetypeError[] = [];
  const { limits } = settings;
  if (settings.inextensible && !(settings.inextensible.source.trim() &&
      settings.inextensible.limit > 0 && Number.isFinite(settings.inextensible.limit)))
    errors.push(skirtError("inextensible", settings.inextensible, "a sourced positive locking extension"));
  if (limits && (!limits.source.trim() || !(limits.shear < Math.PI / 2 &&
    limits.compression < 1) ||
      ![limits.warp, limits.weft, limits.bias, limits.compression, limits.shear].every(
        (value: number): boolean => value >= 0 && Number.isFinite(value))))
    errors.push(skirtError("limits", limits, "sourced nonnegative coupon limits with positive area"));
  if ("compliance" in settings || "bendCompliance" in settings)
    errors.push(skirtError("fabric", settings.fabric.id, "one material law per fit"));
  if (settings.fabric.density !== cut.density)
    errors.push(skirtError("density", settings.fabric.density, "the cut's areal density"));
  if (clearance < settings.fabric.thickness / 2)
    errors.push(skirtError("clearance", clearance, "room for half the cloth thickness"));
  return errors;
}
