import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";

/**
 * Sparse weights for the 15 named visemes. Use this type to generate a typia
 * validator or schema. Each supplied weight is in [0, 1]. Consumers may blend
 * several visemes.
 */
export type IAutoMovieHumanVisemeWeightsSchema = IAutoMovieHumanVisemeWeights;
