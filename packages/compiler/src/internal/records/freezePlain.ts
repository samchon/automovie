/**
 * Recursively freeze plain objects and arrays in place without touching binary
 * views or maps (which throw on `Object.freeze` or remain mutable collections).
 *
 * When `pure` is supplied, every object or array whose entire subtree contains
 * no `Map`, `ArrayBuffer`, or `ArrayBufferView` is added to `pure`, allowing
 * callers to return it directly without cloning.
 */
export function freezePlain(value: unknown, pure?: Set<object>): boolean {
  const seen: Map<object, boolean> = new Map();
  function walk(item: unknown): boolean {
    if (item === null || typeof item !== "object") return true;
    if (
      item instanceof Map ||
      item instanceof ArrayBuffer ||
      ArrayBuffer.isView(item)
    )
      return false;
    const cached: boolean | undefined = seen.get(item);
    if (cached !== undefined) return cached;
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
    if (immutable) pure?.add(item);
    return immutable;
  }
  return walk(value);
}
