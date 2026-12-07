import { BOAT_RECIPE_STROKE } from "./BOAT_RECIPE_STROKE";

/**
 * The stroke rate at a speed.
 *
 * @param speed The boat's speed, metres per second.
 * @returns Strokes a minute.
 */
export function rateBoatRecipe(speed: number): number {
  return (60 * speed) / BOAT_RECIPE_STROKE;
}
