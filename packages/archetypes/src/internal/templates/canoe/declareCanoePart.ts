import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBoat } from "../../../templates/vehicles/AutoMovieArchetypeBoat";

/** A tandem canoe built on the open boat template. */
export function declareCanoePart(
  params?: Omit<AutoMovieArchetypeBoat.ICanoePartParams, "kind">,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeBoat.part({ ...params, kind: "canoe" });
}
