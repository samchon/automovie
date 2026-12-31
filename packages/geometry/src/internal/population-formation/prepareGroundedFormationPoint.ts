import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePopulationTerrain } from "../population-runtime/preparePopulationTerrain";
import { preparePopulationFrame } from "./preparePopulationFrame";

/**
 * Prepare the way from the frame of a population to the world. Over the ground
 * that carries it a point rises by the ground there above that at the anchor.
 */
export function prepareGroundedFormationPoint(
  population: IAutoMoviePopulationPlacement,
  frame: ReturnType<typeof preparePopulationFrame> = preparePopulationFrame(population),
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const { world } = frame;
  const terrain = preparePopulationTerrain(population, true, false);
  return (point): IAutoMovieVector3 => {
    const at: IAutoMovieVector3 = world(point);
    terrain(at, false);
    return at;
  };
}
