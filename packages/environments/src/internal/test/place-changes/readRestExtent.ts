import type { IAutoMovieEnvironment, IAutoMovieWorldBounds } from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";

/** The box of a placed thing in its own frame, metres, or `null` where it has no shape. */
export function readRestExtent(
  { compiler }: IPlaceReading,
  { model }: IAutoMovieEnvironment.IPlacement,
): IAutoMovieWorldBounds | null {
  return model && compiler.model.product(model, { type: "restExtent" }).value;
}
