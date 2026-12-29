import type { IAutoMovieSolidCombination } from "@automovie/interface";

import { prepareSolidCombination } from "../../internal/shape-term/prepareSolidCombination";

/** Regularized operations on closed solids, with the original operands on refusal. */
export namespace AutoMovieGeometrySolid {
  /** Draw and measure the occupied material. A wall hollows a cuboid after its internal faces cancel. */
  export function combine(input: IAutoMovieSolidCombination): IAutoMovieSolidCombination.IAnswer {
    const prepared = prepareSolidCombination(input);
    return prepared.success ? { success: true, value: prepared.value.result } : prepared;
  }

  /** Keep the analytic occupied sections for repeated membership queries in the model frame. */
  export function prepare(
    input: IAutoMovieSolidCombination,
  ): IAutoMovieSolidCombination.IAnswer<IAutoMovieSolidCombination.IReader> {
    return prepareSolidCombination(input);
  }
}
