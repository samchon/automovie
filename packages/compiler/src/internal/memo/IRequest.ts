import type { IAutoMovieCompilerFinding, IAutoMovieCompilerQueryContext } from "@automovie/interface";

import type { IForest, ISelection } from "../inputs";
import type { IFrame } from "./IFrame";
import type { IStore } from "./IStore";

export interface IRequest extends ISelection {
  readonly store: IStore;
  readonly forest: IForest;
  readonly entry: string;
  readonly namespace: string;
  readonly stack: Map<string, string>;
  readonly transient: Set<string>;
  refusal?: IAutoMovieCompilerFinding<"duplicate">;
  context?: IAutoMovieCompilerQueryContext;
  frame?: IFrame;
  seen?: Set<string>;
}
