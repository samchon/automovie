import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieSequence,
} from "@automovie/interface";

import type { IEdit } from "../edit-clock/IEdit";
import type { IBinding } from "./IBinding";

export interface IBoundEdit {
  readonly sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence>;
  readonly edit: IEdit;
  readonly bindings: ReadonlyMap<string, IBinding>;
}
