import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import { digest } from "../content";
import type { IFrame } from "./IFrame";
import type { IMemo } from "./IMemo";
import type { IQuery } from "./IQuery";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { evaluate } from "./evaluate";

// Salsa 72657530fc98 src/zalsa.rs:495–534. Keep the erased implementation
// private to a registration. No consumer can fetch an arbitrary name as Value.
export function register<Key, Value, Kind extends string, Mode extends "content" | "occurrence">(
  store: IStore,
  active: () => IRequest | undefined,
  definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Mode>,
): (context: IAutoMovieCompilerQueryContext,
    key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
  ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null> {
  const previous: IQuery | undefined = store.queries.get(definition.name);
  if (previous && previous.definition !== definition)
    throw new Error("Duplicate compiler query: " + definition.name);
  const query: IQuery = previous ?? {
    name: definition.name, definition,
    execute: definition.execute as IQuery["execute"],
    allocations: definition.allocations as IQuery["allocations"],
  };
  store.queries.set(query.name, query);
  return function call(
    context: IAutoMovieCompilerQueryContext,
    key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
  ): IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null> {
    const request: IRequest | undefined = active();
    if (!request || request.context !== context || !request.frame || store.queries.get(query.name) !== query)
      throw new Error("Foreign or expired compiler context");
    if (key.type !== definition.keying) throw new Error("Wrong query key mode");
    const frame: IFrame = request.frame;
    const id: string = digest([request.namespace, query.name, key]);
    const memo: IMemo = evaluate(request, id, query, key, true);
    if (!request.stack.size && !memo.untracked)
      store.capture?.set(id, memo.value!.result);
    frame.reads.push({ type: "query", id });
    frame.durability = Math.min(frame.durability, memo.durability);
    frame.changed = Math.max(frame.changed, memo.changed);
    frame.untracked ||= memo.untracked;
    const result: ReturnType<IQuery["execute"]> = memo.value!.result;
    return (request.stack.size === 0 ? structuredClone(result) : result) as
      IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>;
  };
}
