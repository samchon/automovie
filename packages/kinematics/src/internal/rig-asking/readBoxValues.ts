import type { IRigBox } from "./IRigBox";
import { setCoordinates } from "./setCoordinates";

/** Give all coordinates of a rig their values at one point of a box. */
export function readBoxValues(
  { rig, coordinates, parameters, still }: IRigBox,
  at: Float64Array,
): Float64Array {
  const values: Float64Array = still.slice();
  for (const [index, coordinate] of parameters.entries())
    values[coordinate] =
    at[index]!;
  setCoordinates(rig, coordinates.rules, values);
  return values;
}
