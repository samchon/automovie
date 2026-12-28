/**
 * Recursively freeze plain objects and arrays in place without touching binary
 * views or maps (which throw on `Object.freeze` or remain mutable collections).
 *
 * @param into `pure` takes every object or array whose entire subtree contains no
 *   `Map`, `ArrayBuffer`, or `ArrayBufferView`, so callers can return it directly without
 *   cloning. `spine` takes the others, which lead to something mutable. `seen` tells of each object
 *   that an earlier call went through whether it is immutable, and is filled further. A caller that
 *   hands it in for a value around an earlier one has only the rest walked.
 * @returns Whether the whole value is immutable now.
 */
export function freezePlain(
  value: unknown,
  into: {
    readonly pure?: Set<object>;
    readonly spine?: Set<object>;
    readonly seen?: Map<object, boolean>;
  } = {},
): boolean {
  const seen: Map<object, boolean> = into.seen ?? new Map();
  function walk(item: unknown): boolean {
    if (item === null || typeof item !== "object") return true;
    if (item instanceof ArrayBuffer || ArrayBuffer.isView(item)) return false;
    const cached: boolean | undefined = seen.get(item);
    if (cached !== undefined) return cached;
    if (item instanceof Map) {
      // A child of the map can also appear outside it. Give lendAnswer
      // one decision for that child whichever occurrence it visits first.
      if (into.spine) {
        seen.set(item, false);
        for (const [key, child] of item) {
          walk(key);
          walk(child);
        }
      }
      return false;
    }
    seen.set(item, true);
    let immutable: boolean = true;
    if (Array.isArray(item)) {
      for (let i: number = 0; i < item.length; ++i)
        if (Object.hasOwn(item, i) && !walk(item[i])) immutable = false;
      if (!Object.isFrozen(item)) Object.freeze(item);
    } else {
      const prototype: unknown = Object.getPrototypeOf(item);
      if (prototype !== null && prototype !== Object.prototype) {
        seen.set(item, false);
        return false;
      }
      for (const key of Object.keys(item))
        if (!walk((item as Readonly<Record<string, unknown>>)[key]))
          immutable = false;
      if (!Object.isFrozen(item)) Object.freeze(item);
    }
    seen.set(item, immutable);
    (immutable ? into.pure : into.spine)?.add(item);
    return immutable;
  }
  return walk(value);
}
