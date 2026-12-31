import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBoat } from "../../../templates/vehicles/AutoMovieArchetypeBoat";

/** A pulling launch built on the open boat template. */
export function declarePullingBoatPart(
  params?: Omit<AutoMovieArchetypeBoat.ILaunchPartParams, "kind">,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeBoat.part({ ...params, kind: "launch" });
}
