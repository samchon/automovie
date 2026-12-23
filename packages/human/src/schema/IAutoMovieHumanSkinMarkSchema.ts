import type { IAutoMovieHumanSkinMark } from "@automovie/interface";

/**
 * One kind of skin mark for a typia validator or schema. The amount and the
 * optional contrast are fractions in [0, 1], the optional size 0.5 to 200
 * millimetres and the optional seed an unsigned 32-bit integer.
 */
export type IAutoMovieHumanSkinMarkSchema = IAutoMovieHumanSkinMark;
