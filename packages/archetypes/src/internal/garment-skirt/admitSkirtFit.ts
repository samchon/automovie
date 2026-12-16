import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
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
): Skirt.Result<Skirt.IFit> {
  const p: Float64Array = fit.positions;
  let stretch: number = 0;
  let edge: ISkirtEdge | undefined;
  for (const candidate of edges) {
    if (candidate.bend) continue;
    const i: number = 3 * candidate.a;
    const k: number = 3 * candidate.b;
    const extension: number = Math.hypot(p[i]! - p[k]!, p[i+1]! - p[k+1]!,
      p[i+2]! - p[k+2]!) / candidate.rest - 1;
    if (extension <= stretch) continue;
    edge = candidate;
    stretch = extension;
    if (!Number.isFinite(stretch)) break;
  }
  if (!(stretch <= limit))
    return { success: false, value: null, errors: [
      skirtError("stretch", { stretch, edge, limit }, "admitted edge extension"),
    ] };
  return { success: true, value: { ...fit, stretch } };
}
