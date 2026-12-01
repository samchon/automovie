/**
 * One record of a short keyed list.
 *
 * A list of entries keeps its keys in the order they were first written and is
 * scanned for a key; each key occurs once.
 */
export interface IAutoMovieEntry<Key, Value> {
  /** The key the record is found by. */
  readonly key: Key;

  /** The value recorded under the key. */
  readonly value: Value;
}
