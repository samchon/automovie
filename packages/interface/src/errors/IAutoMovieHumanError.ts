import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * A neutral Human input failed admission.
 *
 * Syntax identifies an invalid document or field. Measurement identifies a
 * value outside its declared domain. Constraint identifies incompatible
 * measurements, with the other participating fields named in the reason.
 */
export type IAutoMovieHumanError = IAutoMovieErrorBase<
  "human",
  "syntax" | "measurement" | "constraint"
>;
