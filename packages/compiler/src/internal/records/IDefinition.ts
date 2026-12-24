import type { IAutoMovieCompilerRegistry, IAutoMovieMotionInterval } from "@automovie/interface";

/** A computation as it is registered, with the way to read a part of its seconds. */
export interface IDefinition<Key, Value, Kind extends string, Mode extends "content" | "occurrence">
  extends IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Mode> {
  /**
   * The part of an answer that a reader of these seconds may see. It is stated
   * together with `differs` or not at all, because a reader is left alone only
   * when it could not have seen the change.
   */
  readonly within?: (answer: Value, seconds: IAutoMovieMotionInterval) => Value;
}
