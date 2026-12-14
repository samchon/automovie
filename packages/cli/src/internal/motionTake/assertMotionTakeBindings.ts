/**
 * Reject callable data in an owner input that has no explicit named binding.
 */
export function assertMotionTakeBindings(
  source: {
    readonly bindings: readonly { readonly id: string; readonly value: unknown }[];
    readonly human: Readonly<
      Record<string, { readonly performers: readonly { readonly body: unknown }[] }>
    >;
    readonly branch?: { readonly suffix: unknown };
  },
): void {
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
  // Canonical bodies rebind their lazy internal readers through the installed owner.
  for (const input of Object.values(source.human))
    for (const performer of input.performers) visited.add(performer.body);
  /** Traverse runtime owner data without evaluating property getters. */
  function visit(value: unknown, field: string): void {
    if (typeof value === "function") {
      if (!bound.has(value))
        throw new Error(`take-provider: opaque provider at ${field}`);
      return;
    }
    if (
      typeof value !== "object" ||
      value === null ||
      visited.has(value) ||
      ArrayBuffer.isView(value)
    )
      return;
    visited.add(value);
    if (value instanceof Map || value instanceof Set) {
      for (const item of value) visit(item, `${field}[]`);
      return;
    }
    for (const key of Reflect.ownKeys(value)) {
      const descriptor: PropertyDescriptor = Object.getOwnPropertyDescriptor(
        value,
        key,
      )!;
      if (descriptor.get || descriptor.set)
        throw new Error(
          `take-provider: opaque accessor at ${field}.${String(key)}`,
        );
      visit(descriptor.value, `${field}.${String(key)}`);
    }
  }
  visit(source.human, "human");
  visit(source.branch?.suffix, "branch.suffix");
}
