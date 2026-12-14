import { powBinary64 } from "../../binary64/binary64Operations";
import { clampUnitInterval } from "../../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * Prepare cubic ease-out with its input clamped to [0, 1].
 *
 * Godot 7c97c297793c, `scene/animation/easing_equations.h`, `Cubic::out`.
 */
export function prepareOut(): (ratio: number) => number {
  return (ratio: number): number => {
    const u: number = clampUnitInterval(ratio);
    return 1 - powBinary64(1 - u, 3);
  };
}
