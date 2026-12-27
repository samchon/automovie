/** Compare ordered solver inputs, including the order of maps and the sign of zero. */
export function sameInput(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object" ||
    Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (Array.isArray(a) || ArrayBuffer.isView(a)) {
    if (a instanceof DataView) return false;
    const first = a as ArrayLike<unknown>;
    const last = b as ArrayLike<unknown>;
    if (first.length !== last.length) return false;
    for (let i: number = 0; i < first.length; ++i)
      if (!sameInput(first[i], last[i])) return false;
    return true;
  }
  if (a instanceof Map || a instanceof Set) {
    const other = b as ReadonlyMap<unknown, unknown> | ReadonlySet<unknown>;
    if (a.size !== other.size) return false;
    const items = other[Symbol.iterator]();
    for (const item of a)
      if (!sameInput(item, items.next().value)) return false;
    return true;
  }
  const prototype: unknown = Object.getPrototypeOf(a);
  if (prototype !== null && prototype !== Object.prototype) return false;
  const keys: readonly string[] = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  const read = (value: object, key: string): unknown => (value as Record<string, unknown>)[key];
  for (const key of keys)
    if (!Object.hasOwn(b, key) || !sameInput(read(a, key), read(b, key)))
      return false;
  return true;
}
