import { AutoMovieCoreModelMaterial } from "@automovie/core";
import type {
  AutoMovieModelMaterial,
  IAutoMovieModelRestitution,
} from "@automovie/interface";

/**
 * Restitution measurements with their specimen, surface and speed, which
 * `AutoMovieCoreModelMaterial` holds beside the measured friction pairs.
 *
 * Each row applies to the named ball and massive plate tested at the named
 * normal approach speed. A caller can compare its own contact to that
 * specimen before choosing an authored coefficient.
 */
export namespace AutoMovieArchetypeRestitution {
  /** A primary-source normal restitution measurement for a specified test. */
  export type IMeasurement = IAutoMovieModelRestitution;

  /** Every measured row. */
  export const MEASUREMENTS: readonly IMeasurement[] =
    AutoMovieCoreModelMaterial.RESTITUTION;

  /**
   * Find an exact published material-pair and impact-speed measurement.
   *
   * @param material The moving specimen's physical material.
   * @param against The massive stationary counterface's material.
   * @param speed Normal approach speed, metres per second.
   * @returns The source record, or null when this table has no such test.
   */
  export function measurement(
    material: AutoMovieModelMaterial,
    against: AutoMovieModelMaterial,
    speed: number,
  ): IMeasurement | null {
    return AutoMovieCoreModelMaterial.restitution(material, against, speed);
  }
}
