import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { IRigBox } from "./IRigBox";
import { boundCoordinates } from "./boundCoordinates";

/**
 * Bound the values of all coordinates within a part of a box, and how far each goes.
 *
 * A follower of one parameter goes the way that the parameter leads it. With several ones,
 * each of them changes how steeply another one leads. Then the steepest slope in the whole box
 * counts everywhere, so that the ways by each parameter alone add up to no less than the way by
 * all.
 */
export function spreadCoordinates(
  { rig, coordinates: { rules }, parameters, still, steepest }: IRigBox,
  from: Float64Array,
  to: Float64Array,
): ICoordinateSpread {
  const low: Float64Array = still.slice(), high: Float64Array = still.slice(), way: Float64Array = new Float64Array(still.length);
  for (const [index, coordinate] of parameters.entries()) {
    low[coordinate] = from[index]!;
    high[coordinate] = to[index]!;
    way[coordinate] = to[index]! - from[index]!;
  }
  for (
    const [index, { leaders }] of
    boundCoordinates(rig, rules, low, high).entries()
  ) {
    const { coordinate, alone } = rules[index]!;
    way[coordinate] = alone
      ? leaders[0]!.way
      : leaders.reduce((sum, { leader }, slot) => sum + steepest[index]![slot]! * way[leader]!, 0);
  }
  return { low, high, way };
}
