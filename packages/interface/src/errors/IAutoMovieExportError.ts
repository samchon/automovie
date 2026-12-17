import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A refusal to capture, convert or publish a portable asset. */
export interface IAutoMovieExportError extends IAutoMovieErrorBase<
  "export",
  | "revision"
  | "identity"
  | "binding"
  | "interval"
  | "resource"
  | "capacity"
  | "cancelled"
  | "policy"
  | "loss"
> {
  /** Report only a relevant scalar. Never return asset bytes or source records. */
  readonly value: string | number | null;
}
