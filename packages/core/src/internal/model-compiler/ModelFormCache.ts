import type { IModelForm } from "./IModelForm";
import { measureModelFormCost } from "./measureModelFormCost";
import { MODEL_FORM_CACHE_COST_CAPACITY } from "./MODEL_FORM_CACHE_COST_CAPACITY";

interface IEntry {
  readonly cost: number;
  readonly insertion: number;
  access: number;
}

/**
 * A bounded least-frequency/insertion-order cache of forms by content key.
 *
 * This follows `mjCCache` of MuJoCo `da8449a12f4ced1b41fbb8418b863ef437037957`:
 * a read increments the entry's access count, an insertion larger than the
 * remaining capacity is skipped rather than evicting live entries, and lowering
 * the capacity trims the lowest access count, ties by earliest insertion
 * (`mjCCache::Insert`, `mjCCache::Trim` in `src/user/user_cache.cc`;
 * `mjCAssetCompare` in `src/user/user_cache.h`). Capacity and size count
 * deterministic geometric payload scalars as {@link measureModelFormCost}
 * defines; keys and other control or schema metadata cost zero and are not
 * process memory bytes. The shared default capacity adopts MuJoCo's global
 * compiler cache capacity, 500 MiB (`src/user/user_api.cc`,
 * `kGlobalCacheSize = 500 * (1 << 20)`), as the same nominal budget number.
 */
export class ModelFormCache extends Map<string, IModelForm> {
  readonly #entries: Map<string, IEntry> = new Map();
  #cost: number = 0;
  #capacity: number;
  #insertions: number = 0;

  public constructor(capacity: number = MODEL_FORM_CACHE_COST_CAPACITY) {
    super();
    admitCapacity(capacity);
    this.#capacity = capacity;
  }

  /** The deterministic geometric payload scalars currently charged. */
  public get costSize(): number {
    return this.#cost;
  }

  /** The deterministic geometric payload scalar capacity. */
  public get costCapacity(): number {
    return this.#capacity;
  }

  /** A cache hit raises the entry's priority, as `PopulateData` does. */
  public override get(key: string): IModelForm | undefined {
    const form: IModelForm | undefined = super.get(key);
    const entry: IEntry | undefined = this.#entries.get(key);
    if (form !== undefined && entry !== undefined) ++entry.access;
    return form;
  }

  /**
   * Store a new content key when it fits. The key determines the whole input,
   * so an existing key never needs replacement. The key's own text is content
   * metadata and is not charged.
   */
  public override set(key: string, form: IModelForm): this {
    if (this.#entries.has(key)) return this;
    const cost: number = measureModelFormCost(form);
    if (cost > this.#capacity || this.#cost > this.#capacity - cost)
      return this;
    super.set(key, form);
    this.#entries.set(key, {
      cost,
      insertion: this.#insertions++,
      access: 0,
    });
    this.#cost += cost;
    return this;
  }

  public override delete(key: string): boolean {
    const entry: IEntry | undefined = this.#entries.get(key);
    if (entry !== undefined) this.#cost -= entry.cost;
    this.#entries.delete(key);
    return super.delete(key);
  }

  public override clear(): void {
    super.clear();
    this.#entries.clear();
    this.#cost = 0;
    this.#insertions = 0;
  }

  /** Change the geometric payload scalar capacity and trim low-priority entries to meet it. */
  public setCostCapacity(capacity: number): void {
    admitCapacity(capacity);
    this.#capacity = capacity;
    while (this.#overCapacity()) this.delete(this.#lowest());
  }

  /** Whether the charged cost exceeds the admitted budget. */
  #overCapacity(): boolean {
    const charged: number = this.#cost;
    return charged > this.#capacity;
  }

  /** The lowest access count, ties by earliest insertion. */
  #lowest(): string {
    let lowest: [string, IEntry] | undefined;
    for (const entry of this.#entries)
      if (
        lowest === undefined ||
        entry[1].access < lowest[1].access ||
        (entry[1].access === lowest[1].access &&
          entry[1].insertion < lowest[1].insertion)
      )
        lowest = entry;
    if (lowest === undefined) throw new Error("the model form cache is empty");
    return lowest[0];
  }
}

function admitCapacity(capacity: number): void {
  if (!Number.isSafeInteger(capacity) || capacity < 0)
    throw new Error("the model form cache capacity must be a nonnegative safe integer");
}

