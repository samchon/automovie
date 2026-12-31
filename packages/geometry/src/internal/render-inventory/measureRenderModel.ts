import type { IAutoMovieModel, IAutoMovieRenderModelCost } from "@automovie/interface";

import { listRepeatedParts } from "./listRepeatedParts";
import { measureRenderParts } from "./measureRenderParts";
import { realizeRenderParts } from "./realizeRenderParts";

/**
 * Exact geometry cost of one model at one citation tier.
 *
 * Primitives are measured by tessellating them with the engine's own
 * tessellator rather than by a table of formulas: a table would be a second
 * source of truth for how many triangles a sphere has, and the day the
 * tessellator's ring count changes, the budget would still be checking the
 * old number. Bicubic recipes use the same retained finite engine geometry as
 * display; geometryRealization records their incomplete processing
 * independently of cost.
 *
 * Vertex-buffer bytes match `@automovie/render`'s `buildGeometry` and
 * `applyWearShading` uploads: a skin of either kind allocates one 4-slot pair
 * (`24 B/vertex`), a texture for the influences beyond four and another for how
 * its weights change along it,
 * `Uint16Array` and small `<= 65535`-vertex index arrays upload 16-bit indices
 * (`2 B/index`, matching Three's `BufferGeometry.setIndex` `arrayNeedsUint32`
 * threshold), and worn materials expand indexed meshes to non-indexed corners
 * with a `vec2` `wearList` attribute (`8 B/corner`) and zero index bytes. Parts that
 * repeat one another are drawn from one set of buffers, which counts once, while
 * each of them is drawn with all its vertices and triangles.
 */
export function measureRenderModel(
  model: IAutoMovieModel,
  tier: string | null,
): IAutoMovieRenderModelCost {
  const repeats: Int32Array = listRepeatedParts(model);
  return measureRenderParts(model, tier, repeats, realizeRenderParts(model, repeats));
}
