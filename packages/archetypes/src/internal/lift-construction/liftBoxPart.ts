import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { ILiftBoxPart } from "./ILiftBoxPart";

/**
 * Require an upright box part from the lift archetype, the geometry owner.
 */
export function liftBoxPart(car: IAutoMovieModel, id: string): ILiftBoxPart {
  const part: IAutoMovieModelPart | undefined = car.parts.find(
    (entry: IAutoMovieModelPart): boolean => entry.id === id,
  );
  if (
    part?.geometry.type !== "primitive" ||
    part.geometry.shape.type !== "box" ||
    part.transform === null
  )
    throw new Error(`The lift car must supply the positioned box part ${id}.`);
  return {
    ...part,
    geometry: { type: "primitive", shape: part.geometry.shape },
    transform: part.transform,
  };
}
