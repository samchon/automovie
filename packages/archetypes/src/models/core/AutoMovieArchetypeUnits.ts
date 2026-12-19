import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * Converts catalogue measurements to metres, kilograms and radians.
 */
export namespace AutoMovieArchetypeUnits {
  /** Metres per international inch, defined as 0.0254 metres. */
  export const INCH: number = 0.0254;

  /** Metres per international foot, equal to twelve international inches. */
  export const FOOT: number = 12 * INCH;

  /** Kilograms per international avoirdupois pound, defined as 0.45359237. */
  export const POUND: number = 0.45359237;

  /** Kilograms per avoirdupois ounce, equal to one sixteenth of a pound. */
  export const OUNCE: number = POUND / 16;

  /** Metres per millimetre, equal to 0.001. */
  export const MILLIMETRE: number = 0.001;

  /** Metres per centimetre, equal to 0.01. */
  export const CENTIMETRE: number = 0.01;

  /** Radians per degree, equal to pi divided by 180. */
  export const DEGREE: number = Math.PI / 180;

  /**
   * A metric tyre's outer diameter in metres, both sidewalls included, for
   * `AutoMovieCoreModelCompiler.derive`: `width` is the section width in
   * millimetres, `aspect` the sidewall height as a percentage of it and `rim`
   * the rim diameter in inches.
   *
   * @example
   * AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, {
   *   width: 185,
   *   aspect: 60,
   *   rim: 15,
   * }); // 0.603 metres
   */
  export const TYRE: IAutoMovieModelLaw<"width" | "aspect" | "rim"> = {
    terms: [
      { factor: INCH, powers: { rim: 1 } },
      {
        factor: 2 * MILLIMETRE,
        powers: { width: 1, aspect: { power: 1, per: 100 } },
      },
    ],
  };
}
