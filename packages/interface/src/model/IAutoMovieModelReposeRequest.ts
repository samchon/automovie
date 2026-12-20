import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";

/** Reposition parts and contact frames without changing the model's rest mass properties. */
export interface IAutoMovieModelReposeRequest {
  readonly type: "repose";
  /** Pass an empty record to replace only part transforms. */
  readonly contacts: Readonly<Record<string, IAutoMovieTransform>>;
  /** Replacement rigid transforms by part id in model metres. Refuse unknown parts. */
  readonly transforms?: Readonly<Record<string, IAutoMovieTransform>>;
}
