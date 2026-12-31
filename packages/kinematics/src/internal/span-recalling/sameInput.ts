/**
 * Compare ordered solver inputs iteratively, including the order of maps and the sign of zero.
 * Archives can sort record fields. Declarations compare every field by name
 * including source locations. Rigs also ignore source locations.
 */
export function sameInput(a: unknown, b: unknown, mode: "ordered" | "declaration" | "rig" = "ordered"): boolean {
  const stack: unknown[] = [a, b];
  while (stack.length > 0) {
    const right: unknown = stack.pop();
    const left: unknown = stack.pop();
    if (Object.is(left, right)) continue;
    if (
      left === null ||
      right === null ||
      typeof left !== "object" ||
      typeof right !== "object" ||
      Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)
    )
      return false;
    if (ArrayBuffer.isView(left)) {
      if (left instanceof DataView) return false;
      const first = left as unknown as ArrayLike<unknown>;
      const last = right as unknown as ArrayLike<unknown>;
      if (first.length !== last.length) return false;
      for (let i: number = 0; i < first.length; ++i)
        if (!Object.is(first[i], last[i])) return false;
      continue;
    }
    if (Array.isArray(left)) {
      const last = right as readonly unknown[];
      if (left.length !== last.length) return false;
      for (let i: number = left.length - 1; i >= 0; --i)
        stack.push(left[i], last[i]);
      continue;
    }
    if (left instanceof Map) {
      const other = right as ReadonlyMap<unknown, unknown>;
      if (left.size !== other.size) return false;
      const otherKeys = other.keys();
      const otherValues = other.values();
      for (const [key, value] of left) {
        stack.push(value, otherValues.next().value);
        stack.push(key, otherKeys.next().value);
      }
      continue;
    }
    if (left instanceof Set) {
      const other = right as ReadonlySet<unknown>;
      if (left.size !== other.size) return false;
      const items = other[Symbol.iterator]();
      for (const item of left) stack.push(item, items.next().value);
      continue;
    }
    const prototype: unknown = Object.getPrototypeOf(left);
    if (prototype !== null && prototype !== Object.prototype) return false;
    const keys: readonly string[] = mode === "rig"
      ? Object.keys(left).filter((key) => key !== "location") : Object.keys(left);
    const otherKeys: readonly string[] = mode === "rig"
      ? Object.keys(right).filter((key) => key !== "location") : Object.keys(right);
    if (keys.length !== otherKeys.length) return false;
    const leftRecord = left as Record<string, unknown>;
    const rightRecord = right as Record<string, unknown>;
    for (let i: number = keys.length - 1; i >= 0; --i) {
      const key: string = keys[i]!;
      if (otherKeys[i] !== key &&
        (mode === "ordered" || !Object.prototype.propertyIsEnumerable.call(right, key))) return false;
      stack.push(leftRecord[key], rightRecord[key]);
    }
  }
  return true;
}
