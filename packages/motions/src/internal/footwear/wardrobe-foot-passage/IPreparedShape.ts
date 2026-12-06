import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/**
 * A collider shape and the reader of its bounds at a pose.
 */
export interface IPreparedShape {
  shape: IAutoMoviePhysicalShape;
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
}
