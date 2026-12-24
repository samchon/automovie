import type { IAutoMovieHumanEyelash } from "@automovie/interface";

/**
 * One eye's eyelash input for a typia validator or schema. Length measures the
 * longest upper lash in millimetres and is bounded from 0 to 15. Optional are the
 * lashes on a millimetre of the lid and their curl in degrees.
 */
export type IAutoMovieHumanEyelashSchema = IAutoMovieHumanEyelash;
