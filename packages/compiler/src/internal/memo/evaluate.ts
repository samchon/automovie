import type { IAutoMovieCompilerQueryContext, IAutoMovieCompilerRegistry } from "@automovie/interface";

import { digest } from "../content";
import type { IFrame } from "./IFrame";
import type { IIntern } from "./IIntern";
import type { IMemo } from "./IMemo";
import type { IQuery } from "./IQuery";
import type { IRequest } from "./IRequest";
import { createContext } from "./createContext";
import { inputChanged } from "./inputChanged";
import { saveMemo } from "./saveMemo";

const DEFAULT_MAX_CYCLE_ITERATIONS = 200;

function cloneKey<T>(value: T, values: WeakMap<object, IIntern>): T {
  if (value === null || typeof value !== "object") return value;
  if (values.has(value)) return value;
  if (Array.isArray(value)) {
    const len = value.length;
    const copy = new Array<unknown>(len);
    for (let i = 0; i < len; ++i) copy[i] = cloneKey(value[i], values);
    return copy as T;
  }
  if (value instanceof Map) {
    const copy = new Map<unknown, unknown>();
    for (const [k, v] of value) copy.set(cloneKey(k, values), cloneKey(v, values));
    return copy as T;
  }
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer)
    return structuredClone(value);
  const copy: Record<string, unknown> = {};
  const record = value as Record<string, unknown>;
  for (const k in record)
    if (Object.hasOwn(record, k)) copy[k] = cloneKey(record[k], values);
  return copy as T;
}

function cloneKeyEntry(
  key: IAutoMovieCompilerRegistry.IKey<unknown>,
  values: WeakMap<object, IIntern>,
): IAutoMovieCompilerRegistry.IKey<unknown> {
  if (key.occurrence === undefined && (key.input === null || typeof key.input !== "object"))
    return { type: key.type, input: key.input };
  return cloneKey(key, values);
}

function emitObserve(
  request: IRequest,
  query: IQuery,
  key: IAutoMovieCompilerRegistry.IKey<unknown>,
  type: "execute" | "reuse" | "verify",
): (() => void) | undefined {
  let complete: (() => void) | undefined;
  request.store.observe?.({
    type, name: query.name, revision: request.forest.revision, entry: request.entry,
    occurrence: key.occurrence && structuredClone(key.occurrence),
  }, type === "execute" ? (close) => { complete = close; } : undefined);
  return complete;
}

function isMemoValid(
  request: IRequest,
  query: IQuery,
  key: IAutoMovieCompilerRegistry.IKey<unknown>,
  memo: IMemo,
): boolean {
  const { store, forest }: IRequest = request;
  if (store.observe) emitObserve(request, query, key, "verify");
  if (forest.modified[memo.durability] <= memo.verified) return true;
  // A private product has no saved edges. A source-only move is safe,
  // but its first data edit must rebuild the complete dependency list.
  if (memo.restored) return false;
  const reads = memo.reads;
  for (let i = 0; i < reads.length; ++i) {
    const read = reads[i]!;
    if (read.type === "input") {
      if (inputChanged(request, read)) return false;
    } else {
      const child: IMemo = store.memos.get(read.id)!;
      // Shared branches can reuse verification, but each parent has its own change threshold.
      let current: IMemo;
      if (child.verified === forest.revision && !request.stack.has(child.id)) {
        current = child;
      } else if (store.enabled && !store.observe && !child.untracked
          && forest.modified[child.durability] <= child.verified && !request.stack.has(child.id)) {
        child.verified = forest.revision;
        current = child;
      } else {
        current = evaluate(request, child.id, store.queries.get(child.name)!, child.key, false);
      }
      if (current.untracked || current.changed > memo.verified) return false;
    }
  }
  return true;
}

function provisionalMemo(
  request: IRequest,
  id: string,
  query: IQuery,
  key: IAutoMovieCompilerRegistry.IKey<unknown>,
  frame: IFrame,
  result: ReturnType<IQuery["execute"]>,
  heads: Set<string>,
): IMemo {
  return {
    ...frame,
    cycleHeads: heads,
    id,
    entry: request.entry,
    name: query.name,
    digest: "",
    key,
    bytes: 0,
    owners: new Map(),
    inserted: 0,
    extras: new Map(),
    verified: request.forest.revision,
    access: 0,
    count: 0,
    references: 0,
    visited: false,
    provisional: true,
    value: { digest: "", result, bytes: 0, owners: new Map(), references: 0, durability: frame.durability },
  };
}

// Salsa 72657530fc98 src/function/maybe_changed_after.rs:363–398,595–619,
// src/function/fetch.rs:136–172, src/cycle.rs and src/function/execute.rs.
// Verification alone never counts as a use.
export function evaluate(
  request: IRequest,
  id: string,
  query: IQuery,
  key: IAutoMovieCompilerRegistry.IKey<unknown>,
  fetch: boolean,
  content?: string,
  normalize?: () => IAutoMovieCompilerRegistry.IKey<unknown>,
): IMemo {
  const { store, forest }: IRequest = request;
  if (request.stack.has(id)) {
    if (!query.cycle)
      throw new Error("Compiler query cycle: " + [...request.stack.values(), query.name].join(" -> "));
    const cycles = (request.cycles ??= new Map());
    let head = cycles.get(id);
    if (!head) {
      const initial = query.cycle.initial(key);
      head = { value: initial, digest: digest(initial), iteration: 0 };
      cycles.set(id, head);
    }
    const emptyFrame: IFrame = { reads: [], changed: 0, durability: 2, untracked: false };
    return provisionalMemo(request, id, query, key, emptyFrame, head.value, new Set([id]));
  }
  const old: IMemo | undefined = store.memos.get(id);
  let complete: (() => void) | undefined;
  request.stack.set(id, query.name);
  const caller: IAutoMovieCompilerQueryContext | undefined = request.context;
  const parent: IFrame | undefined = request.frame;
  const callerSeen: Set<string> | undefined = request.seen;
  try {
    if (store.enabled && old && (!fetch || old.value) &&
        (old.verified === forest.revision || old.durability === 2 || isMemoValid(request, query, key, old))) {
      old.verified = forest.revision;
      if (fetch) {
        ++old.count;
        old.access = ++store.accessClock;
        old.visited = true;
        if (store.observe) emitObserve(request, query, key, "reuse");
      }
      return old;
    }
    let frame: IFrame = { reads: [], changed: 0, durability: 2, untracked: !store.enabled };
    const resolved: IAutoMovieCompilerRegistry.IKey<unknown> = old ? old.key : normalize ? normalize() : key;
    const owned: IAutoMovieCompilerRegistry.IKey<unknown> = old?.key ?? cloneKeyEntry(resolved, store.values);
    const restored: ReturnType<IQuery["execute"]> | undefined = store.restore?.get(id);
    if (restored && store.enabled) {
      if (store.observe) emitObserve(request, query, key, "reuse");
      frame.changed = forest.revision;
      frame.durability = 0;
      const savedEdges = store.restoreEdges?.get(id);
      if (savedEdges) {
        for (let i = 0; i < savedEdges.length; ++i) {
          const edge = savedEdges[i]!;
          const node = edge.id !== undefined
            ? forest.collections.get(edge.collection)?.members.get(edge.id) : undefined;
          frame.reads.push({
            type: "input",
            collection: edge.collection,
            id: edge.id,
            path: edge.path,
            mode: edge.mode,
            digest: edge.digest,
            created: node?.created,
            revision: forest.revision,
            durability: 0,
          });
        }
        frame.restored = false;
      } else {
        frame.restored = true;
      }
      return saveMemo(request, id, query, owned, frame, restored, fetch);
    }
    request.frame = frame;
    request.seen = undefined;
    request.context = createContext(request, frame);
    if (store.observe) complete = emitObserve(request, query, key, "execute");
    let result: ReturnType<IQuery["execute"]> = query.execute(request.context, owned);

    // Salsa 72657530fc98 src/cycle.rs & src/function/execute.rs (Apache-2.0/MIT):
    // When this query is an opt-in cycle head, iterate until canonical digest convergence
    // or refuse with typed G2 termination="exhausted" at maxIterations.
    if (query.cycle && frame.cycleHeads?.has(id)) {
      const maxIterations: number = query.cycle.maxIterations ?? DEFAULT_MAX_CYCLE_ITERATIONS;
      const head = request.cycles!.get(id)!;
      try {
        for (;;) {
          frame.cycleHeads?.delete(id);
          const candidate: ReturnType<IQuery["execute"]> = query.cycle.refine
            ? query.cycle.refine(head.value, result, head.iteration, owned)
            : result;
          const nextDigest: string = digest(candidate);
          if (nextDigest === head.digest) {
            result = candidate;
            break;
          }
          ++head.iteration;
          if (head.iteration > maxIterations) {
            result = {
              success: false,
              value: null,
              errors: [{
                domain: "compiler",
                kind: "cycle",
                severity: "error",
                producer: query.name,
                path: "",
                segments: [],
                sources: [],
                iterations: [],
                value: head.iteration,
                expected: `fixpoint convergence within ${maxIterations} iterations`,
                reason: `Query cycle for ${query.name} did not converge within ${maxIterations} iterations.`,
                fix: "Ensure the cyclic query update is monotone or raise maxIterations.",
                termination: "exhausted",
                witness: {
                  task: query.name,
                  iterations: head.iteration,
                  bound: maxIterations,
                  unit: "iterations",
                },
              }],
            };
            break;
          }
          head.value = candidate;
          head.digest = nextDigest;
          frame = { reads: [], changed: 0, durability: 2, untracked: !store.enabled };
          request.frame = frame;
          request.seen = undefined;
          request.context = createContext(request, frame);
          result = query.execute(request.context, owned);
        }
      } finally {
        request.cycles?.delete(id);
      }
    }

    // Participants inside an active outer cycle return provisional memos so their
    // reads flatten into the cycle head and they re-evaluate cleanly on the next pass.
    if (frame.cycleHeads?.size) {
      return provisionalMemo(request, id, query, owned, frame, result, frame.cycleHeads);
    }
    delete frame.cycleHeads;

    // Only immutable, dependency-free content can cross entry or pin boundaries.
    const address: string = content && !old && key.type === "content" && frame.durability === 2
      && !frame.untracked ? content : id;
    return saveMemo(request, address, query, owned, frame, result, fetch);
  } finally {
    request.context = caller;
    request.frame = parent;
    request.seen = callerSeen;
    request.stack.delete(id);
    complete?.();
  }
}
