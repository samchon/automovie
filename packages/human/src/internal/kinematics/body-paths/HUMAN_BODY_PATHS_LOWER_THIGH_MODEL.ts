import type { IAutoMovieHumanBodyPaths } from "@automovie/interface";

/**
 * Lower thigh circumference at suprapatella on stature, body mass index and
 * age, women and men: ANSUR II model B (`docs/sources/ansur-ii.md`, "Model
 * B girth regressions"), R2 0.71 and 0.79, residual SD 18.9 and 14.6 mm,
 * `a + stature S + bmi BMI + age A` with S in mm.
 */
export const HUMAN_BODY_PATHS_LOWER_THIGH_MODEL: IAutoMovieHumanBodyPaths.LowerThighModel = [
  { a: -45.2, stature: 0.1538, bmi: 8.0, age: -0.3 },
  { a: -11.8, stature: 0.1383, bmi: 6.75, age: -0.29 },
];
