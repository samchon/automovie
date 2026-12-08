import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Side neck point height (lateral neck height) on stature, mm; ANSUR 1988, R2 0.98 and 0.97. */
export const HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -81.84, b: 0.9073 },
  { a: -85.89, b: 0.9086 },
];
