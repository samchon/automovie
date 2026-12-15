import type { IAutoMovieSingularMatrixBudget } from "@automovie/interface";

import { PHYSICAL_SINGULAR_BUDGET } from "../../internal/physical-singular-budget/PHYSICAL_SINGULAR_BUDGET";

/** Physical singular-matrix budget policy. */
export namespace AutoMovieCorePhysicalSingularBudget {
  /**
   * The SVD work budget every physical target solve shares.
   *
   * A design has at most 1024 residual rows and 64 coordinates, so 65536
   * entries bound it exactly.
   *
   * @returns A new budget record on each call.
   */
  export function defaults(): IAutoMovieSingularMatrixBudget {
    return { ...PHYSICAL_SINGULAR_BUDGET };
  }
}
