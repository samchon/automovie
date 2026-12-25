import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";
import type { IAutoMovieErrorFeasible } from "./IAutoMovieErrorFeasible";
import type { IAutoMovieGeometryError } from "./IAutoMovieGeometryError";

/**
 * A finding about the input of a modeled archetype or one of its sites.
 */
export interface IAutoMovieArchetypeError extends IAutoMovieErrorBase<
  "archetype",
  IAutoMovieArchetypeError.Kind
> {
  /** Producer that owns the admitted contract. */
  readonly archetype: string;

  /** Parameter or contact axis on which admission failed. */
  readonly axis: string;

  /** Feasible input, or null when no range or list applies. */
  readonly feasible: IAutoMovieErrorFeasible | null;

  /** Original geometry or physical constraint finding that prevents realization. */
  readonly source?: IAutoMovieGeometryError | IAutoMovieConstraintError;
}

/** Archetype finding categories. */
export namespace IAutoMovieArchetypeError {
  /** Parameter admission or contact site. */
  export type Kind = "parameter" | "site";
}
