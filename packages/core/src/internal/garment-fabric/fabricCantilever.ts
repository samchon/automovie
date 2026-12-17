import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import type { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import { refuseGeometry } from "../geometry-result/refuseGeometry";

/**
 * Euler-Bernoulli cantilever. Integrate curvature q(L-x)²/(2EI) twice
 * from the clamp. Width cancels between line load and flexural rigidity.
 */
export function fabricCantilever(
  fabric: IAutoMovieGarmentFabric,
  length: number,
  acceleration: number,
): Fabric.Result<number> {
  const tip: number = fabric.density * acceleration * (length **
    2) ** 2 /
    (8 *
    fabric.bending);
  if (!(length > 0 && Number.isFinite(tip)))
    return refuseGeometry("measurement", "Invalid cantilever dimensions or load", {
      value: [length, acceleration],
    });
  return { success: true, value: tip };
}
