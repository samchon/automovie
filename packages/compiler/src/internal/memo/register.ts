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
import { memoKey } from "./memoKey";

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
    name: definition.name, keying: definition.keying, definition,
    ...(definition.opaque ? { opaque: true } : {}),
    ...(definition.cycle ? { cycle: definition.cycle as IQuery["cycle"] } : {}),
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
    let input: string;
    let normalize: (() => IAutoMovieCompilerRegistry.IKey<unknown>) | undefined;
    const primitive: string | undefined = memoKey.primitiveInput(key.input);
    if (primitive !== undefined) {
      input = primitive;
    } else {
      const argument: IIntern | undefined = key.input !== null && typeof key.input === "object"
        ? store.values.get(key.input) : undefined;
      if (argument) {
        input = memoKey.objectInput(argument.inputDigest ??= digest(key.input));
      } else {
        // Honor explicit context.intern() tokens while hashing implicit saveMemo /
        // context.specify outputs by canonical value so composite keys match across archive restores.
        const encoded: IEncoding = encode(key.input, store.handles, store.values, true);
        input = memoKey.objectInput(AutoMovieGeometryPicture.digestAutoMovieBytes(encoded.bytes));
        if (encoded.shared && !encoded.interns)
          normalize = (): IAutoMovieCompilerRegistry.IKey<unknown> => ({ ...key, input: decode(encoded.bytes) });
        else if (encoded.unordered) normalize = (): IAutoMovieCompilerRegistry.IKey<unknown> => orderMaps(key);
      }
    }
    const content: string = memoKey.content(query.name, key.type, input, key.occurrence);
    let capture: IStore["capture"];
    if (store.capture && !query.opaque) {
      let allOpaque: boolean = true;
      for (const name of request.stack.values()) {
        if (!store.queries.get(name)?.opaque) {
          allOpaque = false;
          break;
        }
      }
      if (allOpaque) capture = store.capture;
    }
    const shared = store.memos.has(content);
    // An immutable hit needs a local address only when archiving the request.
    const local = !shared || capture ? memoKey.local(request.namespace, content) : content;
    const id: string = shared ? content : local;
    const memo: IMemo = evaluate(request, id, query, key, true, content, normalize);
    if (memo.provisional) {
      if (memo.cycleHeads) {
        frame.cycleHeads ??= new Set();
        for (const head of memo.cycleHeads) frame.cycleHeads.add(head);
      }
      frame.durability = Math.min(frame.durability, memo.durability);
      frame.changed = Math.max(frame.changed, memo.changed);
      frame.untracked ||= memo.untracked;
      for (const read of memo.reads) {
        if (read.type === "input") frame.reads.push(read);
        else if (!request.seen?.has(read.id) && store.memos.has(read.id)) {
          (request.seen ??= new Set()).add(read.id);
          frame.reads.push(read);
        }
      }
    } else {
      if (capture && !memo.untracked) {
        capture.rows.set(local, memo.value!.result);
        capture.memos.add(memo);
      }
      if (request.stack.size > 0 && (memo.durability !== 2 || memo.untracked)) {
        // An immutable answer cannot invalidate its caller. Retaining a
        // reference would keep a header alive even after value eviction.
        if (!request.seen?.has(memo.id)) {
          (request.seen ??= new Set()).add(memo.id);
          frame.reads.push({ type: "query", id: memo.id });
          frame.durability = Math.min(frame.durability, memo.durability);
          frame.changed = Math.max(frame.changed, memo.changed);
          frame.untracked ||= memo.untracked;
        }
      }
    }
    const result: ReturnType<IQuery["execute"]> = memo.value!.result;
    return (request.stack.size === 0 && !query.opaque ? structuredClone(result) : result) as
      IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>;
  };
}
