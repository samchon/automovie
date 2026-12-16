import type { IAutoMovieArchetypeError, IAutoMovieGarmentSection } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { draftSkirt } from "./draftSkirt";
import { skirtError } from "./skirtError";

/** Preserve the measured split even when left and right totals differ. */
export function sizeSkirt(
  waist: IAutoMovieGarmentSection,
  hip: IAutoMovieGarmentSection,
  style: Skirt.IStyle,
): Skirt.Result<Skirt.ICut> {
  const errors: IAutoMovieArchetypeError[] = [];
  for (const name of ["frontLeft", "frontRight", "backLeft", "backRight"] as const) {
    for (const [level, section] of [["waist", waist], ["hip", hip]] as const)
      if (!(section[name] > 0 && Number.isFinite(section[name])))
        errors.push(skirtError(level + "." + name, section[name], "a positive measured arc"));
    for (const key of ["waistEase", "hipEase"] as const)
      if (!Number.isFinite(style[name][key]))
        errors.push(skirtError(name + "." + key, style[name][key], "finite signed ease"));
  }
  if (errors.length) return { success: false, value: null, errors };
  function quarter(name: "frontLeft" | "frontRight" | "backLeft" | "backRight"): Skirt.IQuarter {
    const { centre, depth, waistEase, hipEase } = style[name];
    return { centre, depth, waist: waist[name] + waistEase, hip: hip[name] + hipEase };
  }
  return draftSkirt({
    ...style, hipDrop: waist.center.y - hip.center.y,
    frontLeft: quarter("frontLeft"), frontRight: quarter("frontRight"),
    backLeft: quarter("backLeft"), backRight: quarter("backRight"),
  });
}
