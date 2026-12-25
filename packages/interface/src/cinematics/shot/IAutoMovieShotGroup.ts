import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieQuaternion } from "../../geometry";
import type { IAutoMovieShotAim } from "./IAutoMovieShotAim";

/** Fit at a declared orientation. Blender a9adc6870907 camera.cc:942–1044. */
export interface IAutoMovieShotGroup {
  readonly type: "group";
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Regions contributing points to the fit at the given orientation.
   *
   * @minItems 1
   * @uniqueItems
   */
  readonly regions: readonly string[];
  /** Camera-to-world unit rotation or orientation from a separate aim. */
  readonly orientation: IAutoMovieQuaternion | IAutoMovieShotAim;
}
