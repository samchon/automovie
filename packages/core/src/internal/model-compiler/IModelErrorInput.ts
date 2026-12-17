import type { IAutoMovieArchetypeError } from "@automovie/interface";

/** The stated or measured facts of a model finding. */
export interface IModelErrorInput extends Omit<
  IAutoMovieArchetypeError,
  "domain" | "severity" | "path" | "expected" | "feasible"
> {
  /** Input path when it differs from the axis. */
  readonly path?: string;

  /** Accepted inputs when a range or a list states them. */
  readonly feasible?: IAutoMovieArchetypeError["feasible"];
}
