import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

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
  const hipDrop = waist.center.y - hip.center.y;
  for (
    const name of
    ["frontLeft", "frontRight", "backLeft", "backRight"] as const
  ) {
    for (const [level, section] of [["waist", waist], ["hip", hip]] as const)
      if (!(section[name] > 0 && Number.isFinite(section[name])))
        errors.push(skirtError(level + "." + name, section[name], "a positive measured arc"));
    for (const key of ["waistEase", "hipEase"] as const)
      if (!Number.isFinite(style[name][key]))
        errors.push(skirtError(name + "." + key, style[name][key], "finite signed ease"));
    for (const [i, { section, ease }] of (style.profile ?? []).entries()) {
      const drop = waist.center.y - section.center.y;
      if (!(drop > 0 && drop <= style.length && section[name] > 0 &&
          section[name] + ease[name] > 0 && Number.isFinite(section[name] + ease[name])))
        errors.push(skirtError("profile[" + i + "]." + name, section, "a positive eased arc below the band and above or at the hem"));
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  function quarter(
    name: "frontLeft" | "frontRight" | "backLeft" | "backRight",
  ): Skirt.IQuarter {
    const { centre, depth, waistEase, hipEase } = style[name];
    const band = waist[name] + waistEase;
    let width = hip[name] + hipEase;
    for (const { section, ease } of style.profile ?? []) {
      const drop = waist.center.y - section.center.y;
      // Below the apex the whole intake is open. The side seam sets
      // the additional width at each station relative to the hip.
      if (drop >= depth)
        width =
          Math.max(width, section[name] + ease[name] + style.flare * (1 - drop / hipDrop));
    }
    // Near the waist an arbitrarily small drop cannot identify a hip
    // width. Check the prescribed dart instead of amplifying the error.
    for (const [i, { section, ease }] of (style.profile ?? []).entries()) {
      const drop = waist.center.y - section.center.y;
      if (drop >= depth) continue;
      const sewn = band +
        style.flare * drop / hipDrop +
        (width -
        band -
        style.flare) * drop / depth;
      const required = section[name] + ease[name];
      if (sewn < required) errors.push(skirtError("profile[" + i + "]." + name,
        { drop, sewn, required }, "a dart depth and intake that admit this eased arc"));
    }
    return { centre, depth, waist: band, hip: width };
  }
  const quarters = {
    frontLeft: quarter("frontLeft"),
    frontRight: quarter("frontRight"),
    backLeft: quarter("backLeft"),
    backRight: quarter("backRight"),
  };
  if (errors.length) return { success: false, value: null, errors };
  return draftSkirt({ ...style, hipDrop, ...quarters });
}
