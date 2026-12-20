import type { IAutoMovieModel } from "./IAutoMovieModel";

/** A decoded model with geometry and any embedded rig. */
export interface IAutoMovieSuppliedAsset {
  readonly type: "asset";
  /** The enclosing declaration supplies the model id. */
  readonly model: Omit<IAutoMovieModel, "id">;
  readonly entity?: never;
}
