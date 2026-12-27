import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * A neutral authored input failed admission for the named `Subject`.
 *
 * Syntax identifies an invalid document or field. Measurement identifies a
 * value outside its declared domain. Constraint identifies incompatible
 * measurements, with the other participating fields named in the reason.
 */
export type IAutoMovieAdmissionError<Subject extends string = string> =
  IAutoMovieErrorBase<Subject, "syntax" | "measurement" | "constraint">;
