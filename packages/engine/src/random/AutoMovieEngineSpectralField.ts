import type {
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { GAUSS_LEGENDRE_8_NODES } from "../internal/numeric-integration/GAUSS_LEGENDRE_8_NODES";
import { GAUSS_LEGENDRE_8_WEIGHTS } from "../internal/numeric-integration/GAUSS_LEGENDRE_8_WEIGHTS";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRandom } from "./AutoMovieEngineRandom";

/**
 * A field of travelling sine waves drawn from a spectrum, the synthesis behind
 * wind gusts, sea surfaces and sway.
 *
 * Use it to author another wave-driven field. For wind use
 * `AutoMovieEngineWind.prepare`, and for a sea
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
   * The band is cut into `count` parts of equal ratio, one wave at each part's
   * geometric middle. The seed draws each wave's phase, and its direction
   * evenly over the spread, turned about the axis square to `direction` nearest
   * +Y. No refusal.
   *
   * Follows the sum of sinusoids in Tessendorf 2004, "Simulating Ocean Water",
   * sections 3 and 4.
   *
   * @param spectrum The spectrum, band, spread and seed.
   * @returns The waves, by increasing wavenumber.
   */
  export function draw(spectrum: ISpectrum): IWave[] {
    const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
      AutoMovieEngineRandom.deriveSeed(spectrum.seed, "spectral-field"),
    );
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      spectrum.direction,
    );
    const axis: IAutoMovieVector3 = spreadAxis(direction);
    const turn: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    const ratio: number = spectrum.highest / spectrum.lowest;
    return Array.from(
      { length: spectrum.count },
      (_: unknown, i: number): AutoMovieEngineSpectralField.IWave => {
        const low: number = spectrum.lowest * ratio ** (i / spectrum.count);
        const high: number =
          i + 1 === spectrum.count
            ? spectrum.highest
            : spectrum.lowest * ratio ** ((i + 1) / spectrum.count);
        const wavenumber: number = Math.sqrt(low * high);
        const rotation: IAutoMovieQuaternion = turn(
          spectrum.spread * (2 * random.float(2 * i + 1) - 1),
        );
        return {
          amplitude: Math.sqrt(2 * variance(spectrum.density, low, high)),
          vector: AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(rotation, direction),
            wavenumber,
          ),
          frequency: spectrum.dispersion(wavenumber),
          phase: 2 * Math.PI * random.float(2 * i),
        };
      },
    );
  }

  /**
   * Reads a sum of waves in closed form.
   *
   * It reads no seed and refuses nothing.
   *
   * Follows Tessendorf 2004, "Simulating Ocean Water", section 3.
   *
   * @param waves The waves.
   * @returns The reader of value, slope, rate and shift at a world point and
   *   film second.
   */
  export function prepareSample(
    waves: readonly IWave[],
  ): (point: IAutoMovieVector3, t: number) => ISample {
    const prepared: IPreparedWave[] = waves.map(
      (wave: IWave): IPreparedWave => ({
        ...wave,
        length: Math.hypot(wave.vector.x, wave.vector.y, wave.vector.z),
      }),
    );
    return (point: IAutoMovieVector3, t: number): ISample => {
      let value: number = 0;
      let rate: number = 0;
      const gradient: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const { vector: k, amplitude, frequency, phase, length } of prepared) {
        const angle: number =
          k.x * point.x + k.y * point.y + k.z * point.z - frequency * t + phase;
        const sine: number = amplitude * Math.sin(angle);
        value += amplitude * Math.cos(angle);
        rate += frequency * sine;
        gradient.x -= k.x * sine;
        gradient.y -= k.y * sine;
        gradient.z -= k.z * sine;
        if (length === 0) continue;
        shift.x -= (k.x * sine) / length;
        shift.y -= (k.y * sine) / length;
        shift.z -= (k.z * sine) / length;
      }
      return { value, gradient, rate, shift };
    };
  }

  interface IPreparedWave extends IWave {
    length: number;
  }

  /*
   * The axis directions spread about: square to the direction and as near +Y as
   * that leaves, or +X for a vertical direction.
   */
  function spreadAxis(direction: IAutoMovieVector3): IAutoMovieVector3 {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      { x: 0, y: 1, z: 0 },
      direction,
      -direction.y,
    );
    return AutoMovieEngineVector3.length(axis) > Number.EPSILON
      ? AutoMovieEngineVector3.normalize(axis)
      : { x: 1, y: 0, z: 0 };
  }

  /*
   * The density's integral over a band, by the eight-point rule.
   */
  function variance(
    density: (wavenumber: number) => number,
    low: number,
    high: number,
  ): number {
    const half: number = (high - low) / 2;
    let sum: number = 0;
    for (let k: number = 0; k < GAUSS_LEGENDRE_8_NODES.length; ++k)
      sum +=
        GAUSS_LEGENDRE_8_WEIGHTS[k]! *
        density((low + high) / 2 + half * GAUSS_LEGENDRE_8_NODES[k]!);
    return sum * half;
  }
}
