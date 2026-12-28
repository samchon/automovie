import type { IMotionTakeBindings } from "./IMotionTakeBindings";

/**
 * Reject callable data in an owner input that has no explicit named binding.
 */
export function assertMotionTakeBindings(source: IMotionTakeBindings): void {
  const bound: Set<unknown> = new Set();
  for (const binding of source.bindings) {
    if (
      typeof binding.value !== "function" ||
      /^(?:npm|install):/u.test(binding.id)
    )
      throw new Error(`take-provider: invalid binding ${binding.id}`);
    bound.add(binding.value);
  }
  const visited: Set<unknown> = new Set();
  // Only a refusal names its field, so the way there is kept as bare keys.
  const way: (PropertyKey | null)[] = [];
  /** Traverse runtime owner data without evaluating property getters. */
  function visit(value: unknown, key: PropertyKey | null): void {
    if (typeof value === "function") {
      if (bound.has(value)) return;
      way.push(key);
      throw new Error(`take-provider: opaque provider at ${nameField(way)}`);
    }
    if (
      typeof value !== "object" ||
      value === null ||
      visited.has(value) ||
      ArrayBuffer.isView(value)
    )
      return;
    visited.add(value);
    way.push(key);
    if (value instanceof Map || value instanceof Set)
      for (const item of value) visit(item, null);
    else
      for (const name of Reflect.ownKeys(value)) {
        const descriptor: PropertyDescriptor = Object.getOwnPropertyDescriptor(
          value,
          name,
        )!;
        if (descriptor.get || descriptor.set) {
          way.push(name);
          throw new Error(
            `take-provider: opaque accessor at ${nameField(way)}`,
          );
        }
        visit(descriptor.value, name);
      }
    way.pop();
  }
  visit(source.declarations, "declarations");
  visit(source.branch, "branch");
}

/** Write the keys from an owner input down to a field, null for a member of a collection. */
function nameField(way: readonly (PropertyKey | null)[]): string {
  return way
    .map((key: PropertyKey | null, index: number): string =>
      key === null ? "[]" : `${index === 0 ? "" : "."}${String(key)}`,
    )
    .join("");
}
