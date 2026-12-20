import type {
  AutoMovieModelMaterial,
  IAutoMovieModelRestitution,
} from "@automovie/interface";

import { MODEL_RESTITUTION } from "../internal/model-compiler/properties/MODEL_RESTITUTION";
import { readModelRestitution } from "../internal/model-compiler/properties/readModelRestitution";

/** What sources measured of the materials a model names. */
export namespace AutoMovieCoreModelMaterial {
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
