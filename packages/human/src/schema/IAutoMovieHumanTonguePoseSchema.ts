import type { IAutoMovieHumanTonguePose } from "@automovie/interface";

/**
 * Optional tongue control weights for a typia validator or schema. Each signed
 * field pairs two opposite movements in [-1, 1]. Press runs from rest at
 * zero to full pressure at one.
 */
export type IAutoMovieHumanTonguePoseSchema = IAutoMovieHumanTonguePose;
