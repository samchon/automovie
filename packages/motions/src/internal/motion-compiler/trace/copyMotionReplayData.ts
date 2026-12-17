/** Reject live handles before structured cloning could invoke an input getter. */
export function copyMotionReplayData<T>(data: T): T {
  const pending: Set<object> = new Set();
  if (data !== null && typeof data === "object") pending.add(data);
  for (const source of pending) {
    const prototype: unknown = Object.getPrototypeOf(source);
    if (
      prototype !== Object.prototype &&
      prototype !== null &&
      prototype !== Array.prototype
    )
      throw new TypeError("Motion replay requires plain binding data.");
    for (const key of Reflect.ownKeys(source)) {
      if (key === "length" && Array.isArray(source)) continue;
      const field: PropertyDescriptor = Object.getOwnPropertyDescriptor(
        source,
        key,
      )!;
      if (typeof key !== "string" || !field.enumerable || !("value" in field) ||
          typeof field.value === "function" || typeof field.value === "symbol")
        throw new TypeError("Motion replay cannot capture live bindings.");
      const value: unknown = field.value;
      if (value !== null && typeof value === "object") pending.add(value);
    }
  }
  return structuredClone(data);
}
