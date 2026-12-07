import type { IHumanMersenneTwisterDrawn } from "./IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterUniform01 } from "./humanMersenneTwisterUniform01";

/**
 * A double on [lower, upper) (`RNG::uniformReal`).
 * Parameter lower: The least value.
 * Parameter upper: The bound above every value.
 * Returns: The reader of the draw, and the generator advanced, from the
 * generator.
 */
export function prepareHumanMersenneTwisterUniformReal(
  lower: number,
  upper: number,
): (state: IHumanMersenneTwisterState) => IHumanMersenneTwisterDrawn {
  const width: number = upper - lower;
  return (state: IHumanMersenneTwisterState): IHumanMersenneTwisterDrawn => {
    const u: IHumanMersenneTwisterDrawn = humanMersenneTwisterUniform01(state);
    return { value: width * u.value + lower, state: u.state };
  };
}
