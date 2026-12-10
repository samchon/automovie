import type { IAutoMovieError } from "../validation/IAutoMovieError";
import type { IAutoMovieValidation } from "../validation/IAutoMovieValidation";
import type { IAutoMovieProductionCheck } from "./IAutoMovieProductionCheck";

/** An authored check that retains a headless SDK report and its findings. */
export interface IAutoMovieProductionCheckValidation
  extends IAutoMovieProductionCheck.IBase {
  /** Select the input-bound validation receipt. */
  readonly kind: "validate";

  /** Project-relative defining module, or the loaded entry when omitted. */
  readonly source?: string;

  /** Project-relative dependencies outside the loaded module graph. */
  readonly inputs: readonly string[];

  /** Evaluate the current inputs and supply a JSON-serializable report. */
  readonly validate: (
    root: string,
  ) => IAutoMovieProductionCheckValidation.IResult | Promise<IAutoMovieProductionCheckValidation.IResult>;
}

/** The report kept in a validation check receipt on success or failure. */
export namespace IAutoMovieProductionCheckValidation {
  /** The SDK's findings and report, both serializable to JSON. */
  export type IResult = IAutoMovieValidation<unknown, IAutoMovieError, unknown>;
}
