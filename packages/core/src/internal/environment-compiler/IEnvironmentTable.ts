/**
 * Values under declared keys: by the key's {@link hashEnvironmentValue}, and
 * among those of one hash by {@link sameEnvironmentValue}.
 */
export interface IEnvironmentTable<Value> {
  /** The keys and values of each hash. */
  readonly buckets: Map<number, IEnvironmentTable.IEntry<Value>[]>;

  /** How many values it holds. */
  size: number;
}
export namespace IEnvironmentTable {
  /** One key and its value. */
  export interface IEntry<Value> {
    /** The key. */
    readonly key: unknown;

    /** The value. */
    readonly value: Value;
  }
}
