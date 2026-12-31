/** Copy at most four slots at each level of a sparse edit. */
const WIDTH = 4;

type Page<T> = (T | Page<T>)[];

interface IIndex<T> extends ReadonlyMap<string, T> {
  readonly positions: ReadonlyMap<string, number>;
  readonly page: Page<T>;
  readonly stride: number;
}

/**
 * Keep the order of a forest's names apart from the versions of their values.
 *
 * An edit with the same names shares the position table and copies each changed
 * page once per batch. No page points back to an earlier edition. Adding or
 * removing names rebuilds the positions in insertion order.
 *
 * @reference [Clojure PersistentVector](https://github.com/clojure/clojure/blob/master/src/jvm/clojure/lang/PersistentVector.java) shares branches outside the path to a replaced slot.
 */
export function orderedIndex<T extends object>(
  source: ReadonlyMap<string, T>,
  changes?: ReadonlyMap<string, T | undefined>,
): ReadonlyMap<string, T> {
  if (changes === undefined) return build(source);
  if (!changes.size) return source;
  if (source.size === 1 && changes.size === 1) {
    const [key, value] = changes.entries().next().value!;
    if (source.has(key)) return value === undefined ? new Map() : new Map([[key, value]]);
  }
  if ("positions" in source) {
    const index = source as IIndex<T>;
    if (replacements(index.positions, changes)) {
      const page = index.page.slice();
      for (const [name, value] of changes) {
        let offset: number = index.positions.get(name)!;
        let prior: Page<T> = index.page;
        let current: Page<T> = page;
        for (let step = index.stride; step > 1; step /= WIDTH) {
          const slot: number = Math.floor(offset / step);
          offset -= slot * step;
          prior = prior[slot] as Page<T>;
          if (current[slot] === prior) current[slot] = prior.slice();
          current = current[slot] as Page<T>;
        }
        current[offset] = value!;
      }
      return indexed(index.positions, page, index.stride);
    }
  }
  const next = new Map(source);
  for (const [key, value] of changes)
    if (value === undefined) next.delete(key);
    else next.set(key, value);
  return build(next);
}

function replacements<T>(
  positions: ReadonlyMap<string, number>,
  changes: ReadonlyMap<string, T | undefined>,
): boolean {
  for (const [key, value] of changes)
    if (value === undefined || !positions.has(key)) return false;
  return true;
}

function build<T extends object>(source: ReadonlyMap<string, T>): ReadonlyMap<string, T> {
  if (source.size <= 1) return source;
  const positions = new Map<string, number>();
  const entries = source.entries();
  // Fill final pages directly. A flat staging array would write every slot twice.
  function fill(size: number, step: number): Page<T> {
    const page: Page<T> = [];
    for (let i = 0; i < size; i += step) {
      if (step === 1) {
        const [key, value] = entries.next().value!;
        positions.set(key, positions.size);
        page.push(value);
      } else page.push(fill(Math.min(step, size - i), step / WIDTH));
    }
    return page;
  }
  let stride = 1;
  while (stride * WIDTH < source.size) stride *= WIDTH;
  return indexed(positions, fill(source.size, stride), stride);
}

function indexed<T>(
  positions: ReadonlyMap<string, number>,
  page: Page<T>,
  stride: number,
): IIndex<T> {
  function* values(rows: Page<T>, step: number): Generator<T> {
    if (step === 1) yield* rows as T[];
    else for (const child of rows) yield* values(child as Page<T>, step / WIDTH);
  }
  function* entries(): Generator<[string, T]> {
    const keys = positions.keys();
    for (const value of values(page, stride)) yield [keys.next().value!, value];
  }
  return {
    positions, page, stride,
    size: positions.size,
    has: (key) => positions.has(key),
    get(key) {
      let offset = positions.get(key);
      if (offset === undefined) return undefined;
      let rows: Page<T> = page;
      for (let step = stride; step > 1; step /= WIDTH) {
        const slot: number = Math.floor(offset / step);
        offset -= slot * step;
        rows = rows[slot] as Page<T>;
      }
      return rows[offset] as T;
    },
    keys: () => positions.keys(),
    values: () => values(page, stride),
    entries,
    [Symbol.iterator]: entries,
    forEach(callback, receiver) {
      for (const [key, value] of entries()) callback.call(receiver, value, key, this);
    },
  };
}
