/**
 * Detach only policy data selected for publication. Keep aliases across
 * independently selected fields and preserve dictionary prototypes. Input
 * objects have already passed the declaration snapshot's data admission.
 */
export function prepareHumanPolicyPublication(): <T>(value: T) => T {
  let copies: Map<object, object> | undefined;
  return copy;

  function copy<T>(value: T): T;
  function copy(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    const prior: object | undefined = copies?.get(value);
    if (prior !== undefined) return prior;
    const pending: object[] = [];
    const result: object = allocate(value);
    for (const source of pending) {
      const target: object = copies!.get(source)!;
      for (const key of Object.keys(source)) {
        const child: unknown = Object.getOwnPropertyDescriptor(source, key)!.value;
        const owned: unknown = child === null || typeof child !== "object"
          ? child
          : copies!.get(child) ?? allocate(child);
        Object.defineProperty(target, key, {
          value: owned, enumerable: true, writable: true, configurable: true,
        });
      }
    }
    return result;

    function allocate(source: object): object {
      const target: object = Array.isArray(source)
        ? []
        : Object.getPrototypeOf(source) === null ? Object.create(null) : {};
      (copies ??= new Map()).set(source, target);
      pending.push(source);
      return target;
    }
  }
}
