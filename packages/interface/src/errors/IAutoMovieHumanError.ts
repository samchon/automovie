import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * A neutral Human input failed admission.
 *
 * Syntax identifies an invalid document or field. Measurement identifies a
 * value outside its declared domain. Constraint identifies incompatible
 * measurements, with the other participating fields named in the reason.
 *
 * @todo Waits for the engine to report a failed constraint with its frames,
 *   interval, value and bound. Then that finding replaces the human law here.
 */
export type IAutoMovieHumanError = IAutoMovieErrorBase<
  "human",
  "syntax" | "measurement" | "constraint"
>;
