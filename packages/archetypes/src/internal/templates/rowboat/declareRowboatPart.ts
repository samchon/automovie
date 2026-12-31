import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBoat } from "../../../templates/vehicles/AutoMovieArchetypeBoat";

/** A fixed-seat rowboat built on the open boat template. */
export function declareRowboatPart(
  params?: Omit<AutoMovieArchetypeBoat.IRowboatPartParams, "kind">,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeBoat.part({ ...params, kind: "rowboat" });
}
