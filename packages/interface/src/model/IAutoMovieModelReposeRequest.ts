import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";

/** Reposition the model from contact frames in model metres. */
export interface IAutoMovieModelReposeRequest {
  readonly type: "repose";
  readonly contacts: Readonly<Record<string, IAutoMovieTransform>>;
}
