import type { PartMeasure } from "./PartMeasure";
import type { PartTurn } from "./PartTurn";

/**
 * Turns an upright frame about one axis of the model by the right-hand rule.
 *
 * About `x` its `+Y` leans to `+z`, about `z` to `-x`, and about `y` it stays upright.
 *
 * @param axis The axis of the model.
 * @param degrees How far it turns.
 */
export function tilted(axis: "x" | "y" | "z", degrees: PartMeasure): PartTurn {
  return { turns: [{ axis, degrees }] };
}
