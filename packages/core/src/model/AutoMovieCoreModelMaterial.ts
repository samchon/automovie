import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  IAutoMovieModelFriction,
  IAutoMovieModelRestitution,
} from "@automovie/interface";

import { MODEL_ACOUSTIC } from "../internal/model-compiler/properties/MODEL_ACOUSTIC";
import { MODEL_FRICTION } from "../internal/model-compiler/properties/MODEL_FRICTION";
import { MODEL_RESTITUTION } from "../internal/model-compiler/properties/MODEL_RESTITUTION";
import { readModelFriction } from "../internal/model-compiler/properties/readModelFriction";
import { readModelRestitution } from "../internal/model-compiler/properties/readModelRestitution";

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

  /** Measured restitution, each row of one specimen, surface and speed. */
  export const RESTITUTION: readonly IAutoMovieModelRestitution[] =
    MODEL_RESTITUTION;

  /**
   * The measured restitution of one material striking another.
   *
   * @param material The striking specimen's material.
   * @param against The stationary massive surface's material.
   * @param speed Normal approach speed, metres per second.
   * @returns The measurement, or `null` when no source here tested that pair at
   *   exactly that speed.
   */
  export function restitution(
    material: AutoMovieModelMaterial,
    against: AutoMovieModelMaterial,
    speed: number,
  ): IAutoMovieModelRestitution | null {
    return readModelRestitution(material, against, speed);
  }
}
