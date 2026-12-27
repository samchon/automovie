/**
 * Copy plain data as `structuredClone` does, so that nobody writes into the original.
 *
 * Records, lists and maps are copied here, because the general copy writes each of them out and reads it
 * back. Everything else, such as a typed array, is left to it. A part that stands at several
 * places stays one in the copy, however small it is, because a reader may find it by itself. Data that holds
 * itself is not plain.
 *
 * @param shared Parts that the copy holds as they are.
 */
export function copyPlainContent<Value>(
  value: Value,
  shared?: ReadonlySet<unknown>,
): Value {
  const known: Map<object, unknown> = new Map();

  function visit(item: unknown): unknown {
    if (!isHeld(item)) return item;
    if (shared !== undefined && shared.has(item)) return item;
    const copied: unknown = known.get(item);
    if (copied !== undefined) return copied;
    const copy: unknown = Array.isArray(item)
      ? visitList(item)
      : item instanceof Map
        ? visitMap(item)
        : visitRecord(item);
    known.set(item, copy);
    return copy;
  }

  function visitList(item: readonly unknown[]): unknown[] {
    const copy: unknown[] = item.slice();
    for (let i: number = 0; i < copy.length; ++i) {
      const part: unknown = copy[i];
      if (isHeld(part)) copy[i] = visit(part);
    }
    return copy;
  }

  function visitMap(
    item: ReadonlyMap<unknown, unknown>,
  ): Map<unknown, unknown> {
    const copy: Map<unknown, unknown> = new Map();
    for (const [key, part] of item) copy.set(visit(key), visit(part));
    return copy;
  }

  function visitRecord(item: object): unknown {
    const prototype: unknown = Object.getPrototypeOf(item);
    if (prototype !== Object.prototype && prototype !== null)
      return structuredClone(item);
    const copy: Record<string, unknown> = { ...item };
    for (const name of Object.keys(copy)) {
      const part: unknown = copy[name];
      if (!isHeld(part)) continue;
      const own: unknown = visit(part);
      if (name === "__proto__")
        Object.defineProperty(copy, name, { value: own, enumerable: true, writable: true, configurable: true });
      else copy[name] = own;
    }
    return copy;
  }

  return visit(value) as Value;
}

/** Whether a part is held by reference, so that it needs a copy of its own. */
function isHeld(part: unknown): part is object {
  return (typeof part === "object" &&
    part !== null) ||
    typeof part === "function";
}
