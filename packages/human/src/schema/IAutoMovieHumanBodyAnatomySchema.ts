import type { IAutoMovieHumanBodyAnatomy } from "@automovie/interface";

/**
 * Optional body observations for typia validation. Lengths, girths, depths and
 * landmark heights use millimetres. Spinal angles use degrees and body fat
 * uses percentage points. Human resolves omitted values from the supplied
 * measurements and its reference tables.
 */
export type IAutoMovieHumanBodyAnatomySchema = IAutoMovieHumanBodyAnatomy;
