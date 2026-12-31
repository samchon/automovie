import type {
  IAutoMovieCompilerStorage,
  IAutoMovieError,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerJobRequest,
  IAutoMovieCompilerKeepRequest,
  IAutoMovieCompilerPin,
} from "../../session";
import type { IDatabase } from "../records/IDatabase";
import type { keepResult } from "../records/keepResult";
import type { IView } from "./IView";

export interface ISession {
  readonly database: IDatabase;
  open(entry: string, isClosed?: () => boolean): IView;
  pin(entry: string): IAutoMovieCompilerPin;
  runJob(
    entry: string,
    request: IAutoMovieCompilerJobRequest,
    viewSignal?: AbortSignal,
  ): ReturnType<AutoMovieCompiler["runJob"]>;
  keep<Value, Finding extends IAutoMovieError, Fallback>(
    entry: string,
    request: IAutoMovieCompilerKeepRequest<Value, Finding, Fallback>,
    storage: IAutoMovieCompilerStorage,
    view: { readonly closed: boolean },
  ): ReturnType<typeof keepResult<Value, Finding, Fallback>>;
}
