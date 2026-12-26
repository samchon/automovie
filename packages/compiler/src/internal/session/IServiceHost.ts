import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IDatabase } from "../records/IDatabase";

/** What a session lends to the installer of a family beside its registry. */
export interface IServiceHost {
  readonly database: Pick<IDatabase, "seen" | "store">;
  readonly identity: AutoMovieCompiler.IProps["identity"];
  readonly generators: NonNullable<AutoMovieCompiler.IProps["generators"]>;
  readonly modelFactories?: AutoMovieCompiler.IProps["modelFactories"];
}
