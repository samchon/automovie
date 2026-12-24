import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

/** A computation of the database. No caller outside of it reads a part of an answer. */
export interface IDefinition<
  Key,
  Value,
  Kind extends string,
  Mode extends "content" | "occurrence",
  Fallback = null,
> extends IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Mode, Fallback> {
  /**
   * The part of an answer that a reader of these seconds may see. It needs `differs`,
   * because a reader is left alone only by a change that it could not have seen.
   * Absent, the answer can only be read as a whole.
   */
  readonly within?: (answer: Value, seconds: IAutoMovieMotionInterval) => Value;
}
