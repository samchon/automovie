import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import { inspectSkirtStrain } from "./inspectSkirtStrain";
import { measureSkirtExtension } from "./measureSkirtExtension";
import { skirtError } from "./skirtError";

/**
 * The extension limit applies to the released fit. During a contact solve
 * a frozen witness can still slide, changing the load on adjacent edges.
 * Test every physical edge on the delivered world coordinates.
 */
export function admitSkirtFit(
  fit: Omit<Skirt.IFit, "stretch">,
  edges: readonly ISkirtEdge[],
  limit: number,
  source?: { cut: Skirt.ICut; support: Skirt.ISupport; settings: ISkirtEnergy; loads: Float64Array },
): Skirt.Result<Skirt.IFit> {
  const { stretch, edge } = measureSkirtExtension(fit.positions, edges);
  if (!(stretch <= limit))
    return { success: false, value: null, errors: [
      skirtError("stretch", {
        stretch, edge, limit,
        strain: source && inspectSkirtStrain(source.cut, source.support.waist,
          source.settings, fit.positions, edge, source.loads),
      }, "admitted edge extension"),
    ] };
  return { success: true, value: { ...fit, stretch } };
}
