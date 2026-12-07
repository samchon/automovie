import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Place a contact on the `+Z` face of an upright case.
 *
 * @param y Height above the model origin, metres.
 * @param depth Case thickness in metres.
 * @returns A contact frame centred in X and facing `+Z`.
 */
export function frontHandheldDevice(
  y: number,
  depth: number,
): ReturnType<typeof AutoMovieArchetypeFrame.facing> {
  return AutoMovieArchetypeFrame.facing(
    AutoMovieEngineVector3.create(0, y, depth / 2),
    AutoMovieEngineVector3.create(0, 0, 1),
    AutoMovieEngineVector3.create(1, 0, 0),
  );
}
