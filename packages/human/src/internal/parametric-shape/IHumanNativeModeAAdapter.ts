import type { IAutoMovieHumanF1NativeLaw } from "@automovie/interface";

import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanNativeModeAAdaptResult } from "./IHumanNativeModeAAdaptResult";
import type { IHumanNativeEditCoverage } from "./IHumanNativeEditCoverage";

/**
 * Prepared closed-form adapter mapping `IAutoMovieHumanF1NativeLaw.IFields`
 * directly into Mode-A wall updates and wall-coupled skeleton rest frames
 * without generating conic source laws or realizing B-rep geometry (#5154).
 */
export interface IHumanNativeModeAAdapter {
  /** Native control paths, including controls that require a rebuild. */
  readonly coverage: ReadonlyMap<string, IHumanNativeEditCoverage>;

  /** Neutral reference fields this adapter evaluates relative to. */
  readonly zero: IAutoMovieHumanF1NativeLaw.IFields;

  /** Served surface owner names matching `ownerSpecs` and every `adapt()` output. */
  readonly ownerNames: readonly string[];

  /** Bake-time Mode-A owner specs ready to pass into `prepareHumanModeAEvaluator`. */
  readonly ownerSpecs: ReadonlyMap<string, IHumanModeAOwnerSpec>;

  /**
   * Adapt complete native fields into Mode-A owner axes/scales and live
    * segment rest frames in closed form. A changed nose root, breast root
    * or breast projection requires full construction and is refused.
   */
  adapt(fields: IAutoMovieHumanF1NativeLaw.IFields): IHumanNativeModeAAdaptResult;
}
