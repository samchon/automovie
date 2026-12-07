import { BOAT_RECIPE_RATES } from "./BOAT_RECIPE_RATES";
import { BOAT_RECIPE_RHYTHM } from "./BOAT_RECIPE_RHYTHM";

/**
 * The drive's share of the stroke cycle at a stroke rate: Kleshnev's rhythm,
 * 0.84 r + 25.1 percent, the rate held inside the measured range.
 *
 * @param strokes The stroke rate, strokes a minute.
 * @returns The share, 0 to 1.
 */
export function driveBoatRecipe(strokes: number): number {
  const r: number = Math.min(
    Math.max(strokes, BOAT_RECIPE_RATES[0]),
    BOAT_RECIPE_RATES[1],
  );
  return BOAT_RECIPE_RHYTHM.slope * r + BOAT_RECIPE_RHYTHM.intercept;
}
