/** A request whose result is independent of the calling occurrence. */
export interface IAutoMovieCompilerContentKey<Key> {
  readonly type: "content";
  readonly input: Key;
  readonly occurrence?: never;
}
