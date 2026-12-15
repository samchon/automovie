import type { AutoMovieHumanSexPair } from "../parameters/AutoMovieHumanSexPair";

/** Sex-specific lower-thigh girth regression on stature, BMI and age. */
export namespace IAutoMovieHumanBodyPaths {
  /**
   * Lower-thigh circumference at the suprapatella, women then men, in mm:
   * `a + stature * S + bmi * BMI + age * A` with stature S in mm.
   *
   * ANSUR II model B girth regression: R2 0.71 and 0.79, residual SD 18.9 and
   * 14.6 mm.
   */
  export type LowerThighModel = AutoMovieHumanSexPair<ILowerThighFit>;

  /** One sex's lower-thigh regression coefficients. */
  export interface ILowerThighFit {
    /** Intercept, millimetres. */
    readonly a: number;

    /** Coefficient on stature, millimetres per millimetre. */
    readonly stature: number;

    /** Coefficient on body mass index, millimetres per kg/m2. */
    readonly bmi: number;

    /** Coefficient on age, millimetres per year. */
    readonly age: number;
  }
}
