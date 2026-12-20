import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanInput,
} from "@automovie/interface";

import type { IPerformanceCall } from "../performance/IPerformanceCall";

export interface IAgreementRole {
  readonly name: string;
  readonly call: IPerformanceCall;
  readonly command: Context.IData<IAutoMovieMotionCompose>;
  readonly input: Context.IData<IAutoMovieMotionHumanInput>;
  readonly law: Context.IData<IAutoMovieMotionHumanAgreedRole<string, string>>;
}
