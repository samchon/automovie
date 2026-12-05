import type { IHumanMersenneTwisterDrawn } from "./IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { prepareHumanMersenneTwisterUniformReal } from "./prepareHumanMersenneTwisterUniformReal";

/**
 * An integer on [lower, upper] (`RNG::uniformInt`): the floor of a real draw
 * on [lower, upper + 1), the upper bound where it rounds above it.
 * Parameter lower: The least value.
 * Parameter upper: The greatest value.
 * Returns: The reader of the draw, and the generator advanced, from the
 * generator.
 */
export function prepareHumanMersenneTwisterUniformInt(
  lower: number,
  upper: number,
): (state: IHumanMersenneTwisterState) => IHumanMersenneTwisterDrawn {
  const real = prepareHumanMersenneTwisterUniformReal(lower, upper + 1);
  return (state: IHumanMersenneTwisterState): IHumanMersenneTwisterDrawn => {
    const drawn: IHumanMersenneTwisterDrawn = real(state);
    const r: number = Math.floor(drawn.value);
    return { value: r > upper ? upper : r, state: drawn.state };
  };
}
