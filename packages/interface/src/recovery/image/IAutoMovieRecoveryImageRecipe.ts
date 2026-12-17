import type { IAutoMovieRecoverySupportLoft } from "../reconstruction/IAutoMovieRecoverySupportLoft";
import type { IAutoMovieRecoveryImageLoft } from "./IAutoMovieRecoveryImageLoft";

/**
 * Saved image reconstruction coefficients for one of the two supported section
 * families. Use the `family` tag to select the matching compilation operation
 * and its budget.
 */
export type IAutoMovieRecoveryImageRecipe =
  | IAutoMovieRecoveryImageLoft
  | IAutoMovieRecoverySupportLoft;
