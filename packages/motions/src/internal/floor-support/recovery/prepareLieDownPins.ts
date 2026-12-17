import type { ILieDownPinsPrepared } from "./ILieDownPinsPrepared";
import type { LieDownPinsPins } from "./LieDownPinsPins";
import { prepareLieDownFootPins } from "./prepareLieDownFootPins";

/**
 * The feet's pins of a standing entry's first phase (`prepareLieDownFootPins`),
 * between the stand's feet and the feet where that phase ends.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `plants`.
 */
export function prepareLieDownPins(
  prepared: ILieDownPinsPrepared,
): LieDownPinsPins {
  return prepareLieDownFootPins(
    prepared.body,
    prepared.standing,
    prepared.landing,
  );
}
