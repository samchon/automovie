import type { IAutoMovieHumanEye } from "@automovie/interface";

/**
 * One eye opening at rest for typia validation. Supply the straight
 * three-dimensional distance between the inner and outer eye corners and the
 * lid separation at the pupil, both in millimetres. The tilt of the corners in
 * degrees and the height and depth of the crease in millimetres may be left out.
 */
export type IAutoMovieHumanEyeSchema = IAutoMovieHumanEye;
