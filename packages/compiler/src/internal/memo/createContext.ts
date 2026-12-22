import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import { decode, digest, encode, type IEncoding, orderMaps } from "../content";
import { collectionKey, durability, type ICollection, type IMember } from "../inputs";
import type { IFrame } from "./IFrame";
import type { IIntern } from "./IIntern";
import type { IQuery } from "./IQuery";
import type { IRequest } from "./IRequest";
import { memoKey } from "./memoKey";
import { projectMember } from "./projectMember";
import { record } from "./record";
import { saveMemo } from "./saveMemo";

const EMPTY_INDEX_DIGEST: string = digest([]);

export function createContext(request: IRequest, frame: IFrame): IAutoMovieCompilerQueryContext {
  // The outer operation runs afresh on every request. Only registered
  // queries retain projections for later verification.
  const tracking = request.stack.size > 0;
  function check(): void {
    if (request.context !== context) throw new Error("Expired compiler context");
  }
  function member<Type extends IAutoMovieDeclaration["type"]>(
    type: Type, id: string, scope?: readonly IAutoMovieCompilerOwner[],
  ): IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>> | undefined {
    check();
    const collection: string = collectionKey(type, scope);
    const group: ICollection | undefined = request.forest.collections.get(collection);
    const node: IMember | undefined = group?.members.get(id);
    if (tracking) record(frame, {
      type: "input", collection, id, path: [], mode: "presence", digest: node && "present",
      revision: group?.revision ?? request.forest.revision, durability: durability(type),
    });
    return node && projectMember(request, frame, check, collection, node) as
      IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>;
  }
  function index<Type extends IAutoMovieDeclaration["type"]>(
    type: Type, scope?: readonly IAutoMovieCompilerOwner[],
  ): readonly IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>[] {
    check();
    const collection: string = collectionKey(type, scope);
    const group: ICollection | undefined = request.forest.collections.get(collection);
    if (!group) {
      if (tracking) record(frame, {
        type: "input", collection, id: undefined, path: [], mode: "index",
        digest: EMPTY_INDEX_DIGEST,
        revision: request.forest.revision, durability: durability(type),
      });
      return [];
    }
    const keys: string[] | undefined = tracking ? new Array<string>(group.members.size) : undefined;
    const out: object[] = new Array<object>(group.members.size);
    let idx = 0;
    for (const [id, node] of group.members) {
      if (keys) keys[idx] = id;
      out[idx] = projectMember(request, frame, check, collection, node);
      ++idx;
    }
    if (keys) record(frame, {
      type: "input", collection, id: undefined, path: [], mode: "index",
      digest: digest(keys),
      revision: group.revision, durability: durability(type),
    });
    return out as IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>[];
  }
  const context: IAutoMovieCompilerQueryContext = {
    member, index,
    digest(value: unknown): string {
      check();
      return digest(value);
    },
    size(value: unknown): number {
      check();
      return encode(value).bytes.length;
    },
    untracked(): void {
      check();
      frame.untracked = true;
      frame.changed = request.forest.revision;
      frame.durability = 0;
    },
    service<Input, Output>(name: string, fn: (input: Input) => Output, input: Input): Output {
      check();
      if (!request.store.observe) return fn(input);
      let complete: (() => void) | undefined;
      request.store.observe({ type: "service", name, entry: request.entry, revision: request.forest.revision },
        (close) => { complete = close; });
      try {
        return fn(input);
      } finally {
        complete?.();
      }
    },
    observe<T>(name: string, operation: () => T): T {
      check();
      if (!request.store.observe) return operation();
      let complete: (() => void) | undefined;
      request.store.observe({ type: "service", name, entry: request.entry, revision: request.forest.revision },
        (close) => { complete = close; });
      try {
        return operation();
      } finally {
        complete?.();
      }
    },
    intern<T extends object>(key: string, value: T): T {
      check();
      if (request.store.values.has(value)) return value;
      request.store.values.set(value, {
        digest: key, inputDigest: key, explicit: true, result: { success: true, value },
        bytes: 0, owners: new Map(), references: 1, durability: 2,
      });
      return value;
    },
    // Salsa 72657530fc98 src/function/specify.rs:19-145 (Apache-2.0/MIT):
    // pre-populate a registered content-keyed query memo from the current query's reads.
    specify<Key, Value, Kind extends string>(
      name: string,
      input: Key,
      result: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>,
    ): void {
      check();
      const query: IQuery | undefined = request.store.queries.get(name);
      if (!query) throw new Error("Unknown compiler query: " + name);
      if (query.keying !== "content")
        throw new Error("Only content-keyed queries can be specified: " + name);
      const { store } = request;
      if (!store.enabled) return;
      const primitive: string | undefined = memoKey.primitiveInput(input);
      let inputKey: string;
      let keyInput: unknown = input;
      if (primitive !== undefined) {
        inputKey = primitive;
      } else {
        const argument: IIntern | undefined = input !== null && typeof input === "object"
          ? store.values.get(input) : undefined;
        if (argument) {
          inputKey = memoKey.objectInput(argument.inputDigest ??= digest(input));
        } else {
          const encoded: IEncoding = encode(input, store.handles, store.values, true);
          inputKey = memoKey.objectInput(AutoMovieGeometryPicture.digestAutoMovieBytes(encoded.bytes));
          if (encoded.shared && !encoded.interns) keyInput = decode(encoded.bytes);
          else if (encoded.unordered) keyInput = orderMaps(input);
        }
      }
      const key: IAutoMovieCompilerRegistry.IKey<unknown> = { type: "content", input: keyInput };
      const content: string = memoKey.content(query.name, "content", inputKey, undefined);
      const id: string = frame.durability === 2 && !frame.untracked
        ? content : memoKey.local(request.namespace, content);
      const childFrame: IFrame = {
        reads: frame.reads.slice(),
        changed: frame.changed,
        durability: frame.durability,
        untracked: frame.untracked,
      };
      saveMemo(request, id, query, key, childFrame, result as ReturnType<IQuery["execute"]>, false);
    },
    ...(request.owner ? { request: request.owner } : {}),
  };
  request.store.handles.add(context);
  return context;
}
