import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerPin, IAutoMovieCompilerSkinRequest } from "../../session";
import type { IDatabase } from "../records/IDatabase";
import type { IView } from "./IView";

export interface ISession {
  readonly database: IDatabase;
  open(entry: string): IView;
  pin(entry: string): IAutoMovieCompilerPin;
  prepareSkin(entry: string, request: IAutoMovieCompilerSkinRequest): ReturnType<AutoMovieCompiler["prepareSkin"]>;
}
