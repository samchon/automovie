import type { IModelForm } from "./IModelForm";
import { ModelTable } from "./ModelTable";
import { hashModelValue } from "./hashModelValue";
import { measureModelFormCost } from "./measureModelFormCost";
import { MODEL_FORM_CACHE_COST_CAPACITY } from "./MODEL_FORM_CACHE_COST_CAPACITY";

interface IEntry {
  readonly form: IModelForm;
  readonly cost: number;
  readonly insertion: number;
  access: number;
}

/**
 * A bounded least-frequency/insertion-order cache of forms by content.
 *
 * A key is the declared structure a form is computed from, held in a
 * {@link ModelTable}, so equal structures share one form and no key is turned
 * into text. The bound follows `mjCCache` of MuJoCo
 * `da8449a12f4ced1b41fbb8418b863ef437037957`: a read increments the entry's
 * access count, an insertion larger than the remaining capacity is skipped
 * rather than evicting live entries, and lowering the capacity trims the lowest
 * access count, ties by earliest insertion (`mjCCache::Insert`,
 * `mjCCache::Trim` in `src/user/user_cache.cc`; `mjCAssetCompare` in
 * `src/user/user_cache.h`). Capacity and size count deterministic geometric
 * payload bytes as {@link measureModelFormCost} defines; keys and other control
 * or schema metadata cost zero and are not process memory bytes. The shared
 * default capacity is MuJoCo's global compiler cache capacity, 500 MiB
 * (`src/user/user_api.cc`, `kGlobalCacheSize = 500 * (1 << 20)`), in the same
 * byte unit.
 */
export class ModelFormCache {
  readonly #entries: ModelTable<IEntry> = new ModelTable();
  #cost: number = 0;
  #capacity: number;
  #insertions: number = 0;

  public constructor(capacity: number = MODEL_FORM_CACHE_COST_CAPACITY) {
    admitCapacity(capacity);
    this.#capacity = capacity;
  }

  /** How many forms it holds. */
  public get size(): number {
    return this.#entries.size;
  }

  /** The deterministic geometric payload bytes currently charged. */
  public get costSize(): number {
    return this.#cost;
  }

  /** The deterministic geometric payload byte capacity. */
  public get costCapacity(): number {
    return this.#capacity;
  }

  /** The form of an equal key; a hit raises its priority, as `PopulateData` does. */
  public get(key: unknown): IModelForm | undefined {
    const entry: IEntry | undefined = this.#entries.get(key);
    if (entry === undefined) return undefined;
    ++entry.access;
    return entry.form;
  }

  /** Whether an equal key holds a form. */
  public has(key: unknown): boolean {
    return this.#entries.has(key);
  }

  /**
   * Store a form under a new key when it fits. The key determines the whole
   * input, so an equal key's form is never replaced.
   */
  public set(key: unknown, form: IModelForm): this {
    this.#insert(key, hashModelValue(key), form);
    return this;
  }

  /**
   * The form of an equal key, or else the one `compute` gives, stored when it
   * fits. The key is hashed once. A `null` from `compute` is returned and not
   * stored.
   */
  public reuse<Form extends IModelForm | null>(
    key: unknown,
    compute: () => Form,
  ): IModelForm | Form {
    const hash: number = hashModelValue(key);
    const held: ModelTable.IEntry<IEntry> | undefined = this.#entries.find(
      key,
      hash,
    );
    if (held !== undefined) {
      ++held.value.access;
      return held.value.form;
    }
    const form: Form = compute();
    if (form !== null) this.#insert(key, hash, form);
    return form;
  }

  /** Drop the form of an equal key; whether there was one. */
  public delete(key: unknown): boolean {
    return this.#drop(key, hashModelValue(key));
  }

  /** Drop every form. */
  public clear(): void {
    this.#entries.clear();
    this.#cost = 0;
    this.#insertions = 0;
  }

  /** Change the geometric payload byte capacity and trim low-priority entries to meet it. */
  public setCostCapacity(capacity: number): void {
    admitCapacity(capacity);
    this.#capacity = capacity;
    while (this.#cost > this.#capacity) {
      const lowest: ModelTable.IEntry<IEntry> = this.#lowest();
      this.#drop(lowest.key, lowest.hash);
    }
  }

  /**
   * Store a form under a key no held key equals, when it fits. `compute` may
   * have stored an equal key meanwhile, so the table is asked again.
   */
  #insert(key: unknown, hash: number, form: IModelForm): void {
    if (this.#entries.find(key, hash) !== undefined) return;
    const cost: number = measureModelFormCost(form);
    if (cost > this.#capacity || this.#cost > this.#capacity - cost) return;
    this.#entries.add(key, hash, {
      form,
      cost,
      insertion: this.#insertions++,
      access: 0,
    });
    this.#cost += cost;
  }

  #drop(key: unknown, hash: number): boolean {
    const held: ModelTable.IEntry<IEntry> | undefined = this.#entries.find(
      key,
      hash,
    );
    if (held === undefined) return false;
    this.#cost -= held.value.cost;
    return this.#entries.delete(key, hash);
  }

  /** The entry of lowest access count, ties by earliest insertion. */
  #lowest(): ModelTable.IEntry<IEntry> {
    let lowest: ModelTable.IEntry<IEntry> | undefined;
    for (const entry of this.#entries.entries())
      if (
        lowest === undefined ||
        entry.value.access < lowest.value.access ||
        (entry.value.access === lowest.value.access &&
          entry.value.insertion < lowest.value.insertion)
      )
        lowest = entry;
    if (lowest === undefined) throw new Error("the model form cache is empty");
    return lowest;
  }
}

function admitCapacity(capacity: number): void {
  if (!Number.isSafeInteger(capacity) || capacity < 0)
    throw new Error("the model form cache capacity must be a nonnegative safe integer");
}
