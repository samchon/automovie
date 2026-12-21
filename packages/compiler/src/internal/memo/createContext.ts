import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { digest, encode } from "../content";
import { collectionKey, durability, type ICollection, type IMember } from "../inputs";
import type { IFrame } from "./IFrame";
import type { IRequest } from "./IRequest";
import { projectMember } from "./projectMember";
import { record } from "./record";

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
    if (tracking) record(frame, {
      type: "input", collection, id: undefined, path: [], mode: "index",
      digest: digest([...(group?.members.keys() ?? [])]),
      revision: group?.revision ?? request.forest.revision, durability: durability(type),
    });
    return Array.from(group?.members.values() ?? [], (node: IMember): object =>
      projectMember(request, frame, check, collection, node)) as
      IAutoMovieCompilerQueryContext.IMember<Extract<IAutoMovieDeclaration, Record<"type", Type>>>[];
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
        digest: key, inputDigest: key, result: { success: true, value },
        bytes: 0, owners: new Map(), references: 1, durability: 2,
      });
      return value;
    },
    ...(request.owner ? { request: request.owner } : {}),
  };
  request.store.handles.add(context);
  return context;
}
