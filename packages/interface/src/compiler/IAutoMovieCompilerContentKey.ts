/** What a computation is asked with. It holds no place of the caller, so all who ask alike share one answer. */
export interface IAutoMovieCompilerContentKey<Key> {
  readonly input: Key;
}
