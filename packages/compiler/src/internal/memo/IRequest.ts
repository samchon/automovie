import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IForest, ISelection } from "../inputs";
import type { IFrame } from "./IFrame";
import type { IMemo } from "./IMemo";
import type { IStore } from "./IStore";

export interface IRequest extends ISelection {
  readonly store: IStore;
  readonly forest: IForest;
  readonly entry: string;
  readonly namespace: string;
  readonly stack: Map<string, string>;
  readonly transient: Set<string>;
  readonly admitted: IMemo[];
  readonly owner?: IAutoMovieCompilerRequest;
  refusal?: IAutoMovieCompilerFinding<"duplicate">;
  context?: IAutoMovieCompilerQueryContext;
  frame?: IFrame;
  seen?: Set<string>;
}
