import type { AutoMovieCompilerKey } from "../compiler";
import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";

/** Immutable S5 snapshot. MuJoCo src/user/user_api.cc:322–350 compiles a spec. */
export interface IAutoMovieModelPublication {
  /** Content identity of the compiled snapshot, including supplied assets. */
  readonly key: AutoMovieCompilerKey;

  /** Rest model with publication labels and dimension provenance. */
  readonly model: IAutoMovieCompiledModel;
}
