import { clampUnitInterval } from "../../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import { smoothstep } from "../../unit-step/smoothstep";

/**
 * Prepare cubic smoothstep with its input clamped to [0, 1].
 *
 * Godot 7c97c297793c, `core/math/math_funcs.h`, `Math::smoothstep`.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the smooth step
 */
export function prepareSmooth(): (ratio: number) => number {
  return (ratio: number): number => {
    return smoothstep(clampUnitInterval(ratio));
  };
}
