import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IForest, ISelection } from "../inputs";
import type { IFrame } from "./IFrame";
import type { IMemo } from "./IMemo";
import type { IQuery } from "./IQuery";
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
  cycles?: Map<string, { value: ReturnType<IQuery["execute"]>; digest: string; iteration: number }>;
  refusal?: IAutoMovieCompilerFinding<"duplicate">;
  context?: IAutoMovieCompilerQueryContext;
  frame?: IFrame;
  seen?: Set<string>;
}
