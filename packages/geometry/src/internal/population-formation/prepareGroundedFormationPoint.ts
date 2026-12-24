import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";
import { preparePopulationFrame } from "./preparePopulationFrame";

/**
 * Prepare the way from the frame of a population to the world. Over the ground
 * that carries it a point rises by the ground there above that at the anchor.
 */
export function prepareGroundedFormationPoint(
  population: IAutoMoviePopulationPlacement,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const { world } = preparePopulationFrame(population);
  const ground = population.ground;
  if (ground === undefined || ground.length === 0) return world;
  const height = prepareReadGroundHeight(ground);
  const datum: number | null = height({
    x: population.anchor.x,
    z: population.anchor.z,
  });
  if (datum === null) return world;
  return (point): IAutoMovieVector3 => {
    const at: IAutoMovieVector3 = world(point);
    const here: number | null = height({ x: at.x, z: at.z });
    return here === null ? at : { ...at, y: at.y + (here - datum) };
  };
}
