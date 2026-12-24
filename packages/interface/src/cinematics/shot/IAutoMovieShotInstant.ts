import type { IAutoMovieCompilerLocation } from "../../compiler";

/** A named instant or event on one occurrence of a performance action. */
export interface IAutoMovieShotInstant {
  readonly type: "instant";
  readonly location?: IAutoMovieCompilerLocation;
  readonly performer: string;
  /** Authored call ids from outermost to innermost, empty at the root. */
  readonly calls: readonly string[];
  /** Declared action anchor id. */
  readonly anchor: string;
  /** Must resolve uniquely within the selected occurrence. */
  readonly name: string;
  /** One selection per enclosing repeat, outermost first. Empty otherwise. */
  readonly iterations: readonly ("first" | "last" | number)[];
  /** Signed film seconds after the resolved instant. */
  readonly offset: number;
}
