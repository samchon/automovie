import { AutoMovieCoreDependency } from "@automovie/core";

import type { IArchetypeBinding } from "./IArchetypeBinding";
import type { IArchetypeOperation } from "./IArchetypeOperation";
import type { IArchetypePlan } from "./IArchetypePlan";

/**
 * Lower a producer's selected branch once. Core validates even disconnected
 * declarations. Only demanded roots acquire an evaluation order. The plan
 * retains no instance data, and a binding retains no earlier generation.
 */
export function compileArchetypePlan<I, O>(
  declarations: readonly IArchetypeOperation<I, O>[],
): IArchetypePlan<I, O> {
  const owner: symbol = Symbol();
  const operations: readonly IArchetypeOperation<I, O>[] = declarations.map(
    (op) => ({ ...op, inputs: [...op.inputs], dependencies: [...op.dependencies] }),
  );
  const indices: Map<keyof O, number> = new Map();
  const errors: string[] = [];
  for (const [index, op] of operations.entries()) {
    const previous: number | undefined = indices.get(op.id);
    if (previous === undefined) indices.set(op.id, index);
    else errors.push(`${op.source}: duplicate ${String(op.id)} at ${operations[previous]!.source}`);
  }
  const graph: ReturnType<typeof AutoMovieCoreDependency.prepare> =
    AutoMovieCoreDependency.prepare(operations.map((op) =>
      op.dependencies.map((key) => {
        const index: number | undefined = indices.get(key);
        if (index === undefined) errors.push(`${op.source}: missing ${String(key)}`);
        return index ?? -1;
      }),
    ));
  if (!graph.success)
    for (const error of graph.errors)
      if (error.cause === "cycle")
        errors.push(`cycle: ${error.witness.map((index) => operations[index]!.source).join(" -> ")}`);
  if (!graph.success || errors.length !== 0) throw new Error(errors.join("\n"));
  const { select } = graph.value;
  const order: ReturnType<typeof select> = select([...indices.values()]);
  if (!order.success) throw new Error(order.errors[0]!.reason);
  const schedules: Map<keyof O, readonly number[]> = new Map();
  function schedule(key: keyof O): readonly number[] {
    const saved: readonly number[] | undefined = schedules.get(key);
    if (saved !== undefined) return saved;
    const index: number | undefined = indices.get(key);
    if (index === undefined) throw new Error(`Unknown construction result ${String(key)}`);
    const selected: ReturnType<typeof select> = select([index]);
    if (!selected.success) throw new Error(selected.errors[0]!.reason);
    schedules.set(key, selected.value);
    return selected.value;
  }
  function create(
    inputs: Readonly<I>,
    slots: Map<keyof O, O[keyof O]>,
    shared: boolean = false,
  ): IArchetypeBinding<I, O> {
    return {
      owner, inputs,
      get slots(): ReadonlyMap<keyof O, O[keyof O]> {
        return slots;
      },
      fork(): IArchetypeBinding<I, O> {
        // Either side may extend the plan first. A hit needs no copy.
        shared = true;
        return create(inputs, slots, true);
      },
      read<K extends keyof O>(key: K): O[K] {
        if (!slots.has(key))
          for (const index of schedule(key)) {
            const op: IArchetypeOperation<I, O> = operations[index]!;
            if (slots.has(op.id)) continue;
            function operand<P extends keyof O>(id: P): O[P] {
              if (!op.dependencies.includes(id) || !slots.has(id))
                throw new Error(`${op.source}: undeclared dependency ${String(id)}`);
              return slots.get(id) as O[P];
            }
            const value: O[keyof O] = op.evaluate(inputs, operand);
            if (shared) {
              slots = new Map(slots);
              shared = false;
            }
            slots.set(op.id, value);
          }
        return slots.get(key) as O[K];
      },
    };
  }
  return {
    bind(inputs, prior) {
      const slots: Map<keyof O, O[keyof O]> = new Map();
      // A retained operation already has every prerequisite. Walking once in
      // dependency order drops its descendants even if requested much later.
      if (prior?.owner === owner)
        for (const index of order.value!) {
          const op: IArchetypeOperation<I, O> = operations[index]!;
          if (prior.slots.has(op.id) &&
            op.dependencies.every((key) => slots.has(key)) &&
            op.inputs.every((key) => Object.is(inputs[key], prior.inputs[key]) &&
              Object.hasOwn(inputs, key) === Object.hasOwn(prior.inputs, key)))
            slots.set(op.id, prior.slots.get(op.id)!);
        }
      return create(inputs, slots);
    },
  };
}
