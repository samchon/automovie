import type { IAutoMovieCompilerRegistry } from "./IAutoMovieCompilerRegistry";

/** A request resolved in a specific placement and repetition. */
export interface IAutoMovieCompilerOccurrenceKey<Key> {
  readonly type: "occurrence";
  readonly input: Key;
  readonly occurrence: IAutoMovieCompilerRegistry.IOccurrence;
}
