/**
 * Capture plain records, arrays and scalars as a frozen tree, keeping each
 * branch of the prior capture that reads the same.
 *
 * A branch reads the same when its keys, their order and their values are equal,
 * so a consumer that enumerates a kept branch sees the current order.
 */
export function captureDependencyInputs(input: unknown, prior: unknown): unknown {
  if (typeof input !== "object" || input === null) return input;
  const array: boolean = Array.isArray(input);
  if (!array && Object.getPrototypeOf(input) !== Object.prototype)
    throw new TypeError("Expected plain dependency inputs");
  const before: object | undefined =
    typeof prior === "object" &&
    prior !== null &&
    Object.isFrozen(prior) &&
    Array.isArray(prior) === array
      ? prior
      : undefined;
  const keys: string[] = Object.keys(input);
  const beforeKeys: string[] = before === undefined ? [] : Object.keys(before);
  let same: boolean =
    before !== undefined &&
    keys.length === beforeKeys.length &&
    (!array ||
      (input as unknown[]).length === (before as unknown[]).length);
  const next: object = array ? new Array((input as unknown[]).length) : {};
  for (const [at, key] of keys.entries()) {
    const old: unknown =
      before !== undefined && Object.hasOwn(before, key)
        ? Reflect.get(before, key)
        : undefined;
    const value: unknown = captureDependencyInputs(Reflect.get(input, key), old);
    if (same && (beforeKeys[at] !== key || !Object.is(old, value)))
      same = false;
    // Plain assignment to this name would set the prototype instead.
    if (key === "__proto__")
      Object.defineProperty(next, key, { value, enumerable: true });
    else Reflect.set(next, key, value);
  }
  return same ? before : Object.freeze(next);
}
