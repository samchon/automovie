import { AutoMovieEngineFraming } from "@automovie/engine";
import type { IAutoMovieModel, IAutoMoviePropBox } from "@automovie/interface";

/**
 * Measure a kit prototype's visible rest extent in its own frame, in metres,
 * using the same geometry as film framing.
 *
 * @param model The equipment model selected by the producer.
 * @returns Model-local bounds used for footprint and floor seating.
 * @throws {Error} If the model has no measurable rest extent.
 */
export function measureFurnishRoom(model: IAutoMovieModel): IAutoMoviePropBox {
  const result: IAutoMoviePropBox | null =
    AutoMovieEngineFraming.computeModelRestExtent(model);
  if (result === null)
    throw new Error(`${model.id} has no measurable furniture geometry`);
  return result;
}
