import type { IAutoMovieCompilerNode } from "../compiler";
import type { IAutoMovieModel } from "./IAutoMovieModel";

/** Already decoded model. S0 computes the canonical key once on admission. */
export interface IAutoMovieSuppliedModel extends IAutoMovieCompilerNode {
  /** Select supplied data without invoking model construction or file I/O. */
  readonly type: "supplied-model";
  /** Imported or recovered payload. Its identity comes from this declaration. */
  readonly model: Omit<IAutoMovieModel, "id">;
}
