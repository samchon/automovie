import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  IAutoMovieModelFriction,
} from "@automovie/interface";

import { MODEL_ACOUSTIC } from "../internal/model-compiler/properties/MODEL_ACOUSTIC";
import { MODEL_FRICTION } from "../internal/model-compiler/properties/MODEL_FRICTION";
import { readModelFriction } from "../internal/model-compiler/properties/readModelFriction";

/** What sources measured of the materials a model names. */
export namespace AutoMovieCoreModelMaterial {
  /** Measured friction by its two materials, sorted and joined by `/`. */
  export const FRICTION: Readonly<Record<string, IAutoMovieModelFriction>> =
    MODEL_FRICTION;

  /**
   * The class each material sounds as when struck, or `null` for `composite`,
   * whose declaration states it.
   */
  export const ACOUSTIC: Readonly<
    Record<AutoMovieModelMaterial, AutoMovieAcousticMaterial | null>
  > = MODEL_ACOUSTIC;

  /**
   * The measured friction of two materials.
   *
   * @param a One material.
   * @param b The other, in either order.
   * @returns The coefficients with their source, or `null` when no source here
   *   measured the pair.
   */
  export function friction(
    a: AutoMovieModelMaterial,
    b: AutoMovieModelMaterial,
  ): IAutoMovieModelFriction | null {
    return readModelFriction(a, b);
  }
}
