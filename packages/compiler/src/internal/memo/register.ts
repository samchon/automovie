import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import { decode, digest, encode, type IEncoding, orderMaps } from "../content";
import type { IFrame } from "./IFrame";
import type { IIntern } from "./IIntern";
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
    if (key.type !== definition.keying || (key.type === "occurrence") !== !!key.occurrence)
      throw new Error("Wrong query key mode");
    const frame: IFrame = request.frame;
    const argument: IIntern | undefined = key.input !== null && typeof key.input === "object"
      ? store.values.get(key.input) : undefined;
    let input: string;
    let ordered: IAutoMovieCompilerRegistry.IKey<unknown> = key;
    if (argument) input = argument.inputDigest ??= digest(key.input);
    else {
      const encoded: IEncoding = encode(key.input, store.handles);
      input = AutoMovieGeometryPicture.digestAutoMovieBytes(encoded.bytes);
      if (encoded.shared) ordered = { ...key, input: decode(encoded.bytes) };
      else if (encoded.unordered) ordered = orderMaps(key);
    }
    const content: string = digest([query.name, key.type, input, key.occurrence]);
    const local: string = digest([request.namespace, content]);
    const id: string = store.memos.has(content) ? content : local;
    const memo: IMemo = evaluate(request, id, query, ordered, true, content);
    if (!request.stack.size && !memo.untracked)
      store.capture?.set(local, memo.value!.result);
    frame.reads.push({ type: "query", id: memo.id });
    frame.durability = Math.min(frame.durability, memo.durability);
    frame.changed = Math.max(frame.changed, memo.changed);
    frame.untracked ||= memo.untracked;
    const result: ReturnType<IQuery["execute"]> = memo.value!.result;
    return (request.stack.size === 0 ? structuredClone(result) : result) as
      IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>;
  };
}
