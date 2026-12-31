import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerQueryContext,
  IAutoMovieSequence,
} from "@automovie/interface";

import type { IEdit } from "../edit-clock/IEdit";
import type { IBinding } from "./IBinding";

export interface IBoundEdit {
  readonly sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence>;
  readonly edit: IEdit;
  readonly bindings: ReadonlyMap<string, IBinding>;
  /** Traced Compiler dependency for reading the sequence declaration. */
  readonly sequenceDependency?: IAutoMovieCompilerDependency;
  /** Traced Compiler dependencies (shot read + compiled scene chain) per entry id. */
  readonly entryDependencies?: ReadonlyMap<
    string,
    readonly IAutoMovieCompilerDependency[]
  >;
}
