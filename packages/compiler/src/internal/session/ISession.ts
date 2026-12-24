import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerJobRequest,
  IAutoMovieCompilerPin,
} from "../../session";
import type { IDatabase } from "../records/IDatabase";
import type { IView } from "./IView";

export interface ISession {
  readonly database: IDatabase;
  open(entry: string): IView;
  pin(entry: string): IAutoMovieCompilerPin;
  runJob(
    entry: string,
    request: IAutoMovieCompilerJobRequest,
  ): ReturnType<AutoMovieCompiler["runJob"]>;
}
