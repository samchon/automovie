import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import { inspectSkirtStrain } from "./inspectSkirtStrain";
import { measureSkirtExtension } from "./measureSkirtExtension";
import { measureSkirtStrain } from "./measureSkirtStrain";
import { skirtError } from "./skirtError";

/**
 * The extension limit applies to the released fit. During a contact solve
 * a frozen witness can still slide, changing the load on adjacent edges.
 * Measure the springs on physical edges. A continuous fabric also
 * carries load between those directions, including across a dart.
 */
export function admitSkirtFit(
  fit: Omit<Skirt.IFit, "stretch">,
  edges: readonly ISkirtEdge[],
  limit: number,
  source?: { cut: Skirt.ICut; support: Skirt.ISupport; settings: ISkirtEnergy; loads?: Float64Array },
): Skirt.Result<Skirt.IFit> {
  const { stretch: extension, edge } = measureSkirtExtension(
    fit.positions,
    edges,
  );
  const strain = source?.settings.potential &&
    measureSkirtStrain(source.cut, fit.positions, edge);
  if (source?.settings.potential && !strain)
    return { success: false, value: null, errors: [
      skirtError("strain", fit.steps, "regular material directions on every face"),
    ] };
  const stretch: number = strain
    ? Math.max(extension, strain.peak.principal.ratio - 1)
    : extension;
  const lock = source?.settings.inextensible;
  if (!(stretch <= limit) || (lock && !(stretch <= lock.limit)))
    return { success: false, value: null, errors: [
      skirtError("stretch", {
        stretch: extension, edge, limit, lock, tensile: stretch, steps: fit.steps,
        strain: source && strain && inspectSkirtStrain(source.cut, source.support.waist,
          source.settings, fit.positions, edge, source.loads, strain),
      }, "admitted tensile extension"),
    ] };
  if (!strain) return { success: true, value: { ...fit, stretch } };
  const { peak, shear, minimum } = strain;
  const measured: Skirt.IStrain = {
    warp: Math.max(0, peak.warp.ratio - 1),
    weft: Math.max(0, peak.weft.ratio - 1),
    bias: Math.max(0, peak.positiveBias.ratio - 1, peak.negativeBias.ratio - 1),
    compression: Math.max(0, 1 - minimum),
    shear,
    source: source?.settings.limits?.source,
  };
  const limits = source?.settings.limits;
  if (
    limits &&
    (["warp", "weft", "bias", "compression", "shear"] as const).some((
    k,
  ) => measured[k] > limits[k])
  )
    return { success: false, value: null, errors: [
      skirtError("limits", { measured, limits, peak, steps: fit.steps }, "the measured fabric range"),
    ] };
  return { success: true, value: { ...fit, stretch, strain: measured } };
}
