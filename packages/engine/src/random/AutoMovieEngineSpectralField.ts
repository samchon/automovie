import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";

/**
 * A field of travelling sine waves drawn from a spectrum, the synthesis behind
 * wind gusts, sea surfaces and sway.
 *
 * Use it to author another wave-driven field. For wind use
 * `AutoMovieEngineEnvironment.wind`, and for a sea
 * `AutoMovieEngineWaterSurface.prepare`. Skill changes nothing here.
 */
export namespace AutoMovieEngineSpectralField {
  /**
   * One travelling wave: `amplitude cos(vector · point − frequency t + phase)`.
   */
  export interface IWave {
    /** The amplitude, in the field's unit, not negative. */
    amplitude: number;

    /** The wave vector, radians per metre. */
    vector: IAutoMovieVector3;

    /** The angular frequency, radians per second. */
    frequency: number;

    /** The phase at the origin at second 0, radians. */
    phase: number;
  }

  /** A field at a point and second. */
  export interface ISample {
    /** The sum of the waves, in their unit. */
    value: number;

    /** Its slope along each world axis, that unit per metre. */
    gradient: IAutoMovieVector3;

    /** Its rate, that unit per second. */
    rate: number;

    /**
     * Minus the sum of each wave's amplitude times its sine along its unit
     * vector: the shift a Gerstner surface takes, in the waves' unit.
     */
    shift: IAutoMovieVector3;
  }

  /** What waves are drawn from. */
  export interface ISpectrum {
    /**
     * The variance density at a wavenumber, the field's unit squared times
     * metres, not negative.
     *
     * @param wavenumber Radians per metre.
     * @returns The density.
     */
    density: (wavenumber: number) => number;

    /**
     * The angular frequency at a wavenumber.
     *
     * @param wavenumber Radians per metre.
     * @returns Radians per second.
     */
    dispersion: (wavenumber: number) => number;

    /** The least wavenumber drawn, radians per metre, positive. */
    lowest: number;

    /** The greatest wavenumber drawn, radians per metre, above `lowest`. */
    highest: number;

    /** How many waves are drawn, at least 1. */
    count: number;

    /** The direction the waves travel about, any nonzero length. */
    direction: IAutoMovieVector3;

    /**
     * The half angle the directions spread over, degrees, 0 to 180; 0 draws
     * every wave along `direction`.
     */
    spread: number;

    /** The seed; equal seeds draw equal waves. */
    seed: string;
  }

  /**
   * Draws waves whose squared amplitudes sum to twice the spectrum's variance
   * over the drawn band.
   *
   * The seed draws each wave's phase and direction. No refusal.
   *
   * Follows the sum of sinusoids in Tessendorf 2004, "Simulating Ocean Water",
   * sections 3 and 4.
   *
   * @param spectrum The spectrum, band, spread and seed.
   * @returns The waves, by increasing wavenumber.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function draw(spectrum: ISpectrum): IWave[] {
    return pendingKernel("AutoMovieEngineSpectralField.draw", [spectrum]);
  }

  /**
   * Reads a sum of waves in closed form.
   *
   * It reads no seed and refuses nothing.
   *
   * Follows Tessendorf 2004, "Simulating Ocean Water", section 3.
   *
   * @param waves The waves.
   * @param point The point, world metres.
   * @param seconds Film seconds.
   * @returns The value, slope, rate and shift.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function sample(
    waves: readonly IWave[],
    point: IAutoMovieVector3,
    seconds: number,
  ): ISample {
    return pendingKernel("AutoMovieEngineSpectralField.sample", [
      waves,
      point,
      seconds,
    ]);
  }
}
