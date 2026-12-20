import type { IModelValueHeld } from "./IModelValueHeld";
import { hashModelValue } from "./hashModelValue";
import { sameModelValue } from "./sameModelValue";

/**
 * Values under declared keys: by the key's {@link hashModelValue}, and among
 * those of one hash by {@link sameModelValue}, as Salsa `72657530fc` interns a
 * key by `hasher.hash_one(&key)` and then equality (`src/interned.rs`,
 * `intern_id`). Keys that state one structure share a value whatever order their
 * records list their fields in, and no key is ever turned into text.
 */
export class ModelTable<Value> {
  private readonly buckets: Map<number, ModelTable.IEntry<Value>[]> = new Map();
  private readonly held: IModelValueHeld.Reader | undefined;
  private count: number = 0;

  /** @param held Reads a key's record compared by what it holds. */
  public constructor(held?: IModelValueHeld.Reader) {
    this.held = held;
    Object.defineProperties(this, {
      buckets: { enumerable: false },
      held: { enumerable: false },
      count: { enumerable: false },
    });
  }

  /** The key's hash, as this table folds it. */
  public hash(key: unknown): number {
    return hashModelValue(key, this.held);
  }

  /** How many values it holds. */
  public get size(): number {
    return this.count;
  }

  /** The entry of a key equal to this one, or `undefined`. */
  public find(
    key: unknown,
    hash: number = this.hash(key),
  ): ModelTable.IEntry<Value> | undefined {
    return this.buckets
      .get(hash)
      ?.find((entry: ModelTable.IEntry<Value>): boolean =>
        sameModelValue(entry.key, key, this.held),
      );
  }

  /** The value of a key equal to this one, or `undefined`. */
  public get(key: unknown): Value | undefined {
    return this.find(key)?.value;
  }

  /** Whether a key equal to this one holds a value. */
  public has(key: unknown): boolean {
    return this.find(key) !== undefined;
  }

  /** Hold a value under a key, in place of the one an equal key holds. */
  public set(key: unknown, value: Value): this {
    const hash: number = this.hash(key);
    const known: ModelTable.IEntry<Value> | undefined = this.find(key, hash);
    if (known !== undefined) known.value = value;
    else this.add(key, hash, value);
    return this;
  }

  /** Hold a value under a key of this hash that no held key equals. */
  public add(key: unknown, hash: number, value: Value): void {
    const bucket: ModelTable.IEntry<Value>[] | undefined =
      this.buckets.get(hash);
    if (bucket === undefined) this.buckets.set(hash, [{ key, hash, value }]);
    else bucket.push({ key, hash, value });
    ++this.count;
  }

  /** Drop the value of a key equal to this one; whether there was one. */
  public delete(key: unknown, hash: number = this.hash(key)): boolean {
    const bucket: ModelTable.IEntry<Value>[] | undefined =
      this.buckets.get(hash);
    const at: number =
      bucket?.findIndex((entry: ModelTable.IEntry<Value>): boolean =>
        sameModelValue(entry.key, key, this.held),
      ) ?? -1;
    if (at === -1) return false;
    if (bucket!.length === 1) this.buckets.delete(hash);
    else bucket!.splice(at, 1);
    --this.count;
    return true;
  }

  /** Drop every value. */
  public clear(): void {
    this.buckets.clear();
    this.count = 0;
  }

  /** Every entry, a hash's in the order they were added. */
  public *entries(): IterableIterator<ModelTable.IEntry<Value>> {
    for (const bucket of this.buckets.values()) yield* bucket;
  }
}
export namespace ModelTable {
  /** One key, its hash and its value. */
  export interface IEntry<Value> {
    /** The key. */
    readonly key: unknown;

    /** The key's hash, as the table folds it. */
    readonly hash: number;

    /** The value. */
    value: Value;
  }
}
