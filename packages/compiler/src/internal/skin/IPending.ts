import type { AutoMovieCompiler } from "../../AutoMovieCompiler";

export interface IPending {
  readonly work: ReturnType<AutoMovieCompiler["prepareSkin"]>;
  readonly limit: number;
  readonly replace: boolean;
}
