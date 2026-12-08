import { clampUnitInterval } from "../../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * Prepare cubic smoothstep with its input clamped to [0, 1].
 *
 * Godot 7c97c297793c, `core/math/math_funcs.h`, `Math::smoothstep`.
 */
export function prepareSmooth(): (ratio: number) => number {
  return (ratio: number): number => {
    const u: number = clampUnitInterval(ratio);
    return u * u * (3 - 2 * u);
  };
}
