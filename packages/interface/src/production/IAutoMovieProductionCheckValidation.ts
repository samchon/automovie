import type { IAutoMovieError } from "../validation/IAutoMovieError";
import type { IAutoMovieValidation } from "../validation/IAutoMovieValidation";
import type { IAutoMovieProductionCheck } from "./IAutoMovieProductionCheck";

/** An authored check that retains a headless SDK validation outcome. */
export interface IAutoMovieProductionCheckValidation
  extends IAutoMovieProductionCheck.IBase {
  /** Select the input-bound validation receipt. */
  readonly kind: "validate";

  /** Project-relative defining module, or the loaded entry when omitted. */
  readonly source?: string;

  /** Project-relative dependencies outside the loaded module graph. */
  readonly inputs: readonly string[];

  /** Evaluate the current inputs and supply a JSON-serializable validation. */
  readonly validate: (
    root: string,
  ) => IAutoMovieProductionCheckValidation.IResult | Promise<IAutoMovieProductionCheckValidation.IResult>;
}

/** Result shapes retained in a validation check receipt. */
export namespace IAutoMovieProductionCheckValidation {
  /** SDK findings and available success or fallback data, serializable to JSON. */
  export type IResult =
    | IAutoMovieValidation<unknown>
    | IAutoMovieValidation.IFailure<IAutoMovieError, unknown>;
}
