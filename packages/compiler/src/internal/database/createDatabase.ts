import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerEdit } from "../../session";
import { digest } from "../content";
import { finding, report } from "../diagnostics";
import { emptyForest, type IForest, type IRoot, overlayForest, snapshotRoot, stage } from "../inputs";
import { createContext, createStore, type IFrame, type IRequest, type IStore, register, trim } from "../memo";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import type { IMemory } from "./IMemory";
import type { ISourcePin } from "./ISourcePin";

export function createDatabase(props: AutoMovieCompiler.IProps = {}): IDatabase {
  const store: IStore = createStore(props);
  const lifetime: AbortController = new AbortController();
  const entries: Map<string, IForest> = new Map();
  const pins: Map<ISourcePin, IForest> = new Map();
  let active: IRequest | undefined;
  let writing: boolean = false;
  let closed: boolean = false;
  let bundle: string | undefined;
  function memory(): IMemory {
    const snapshots: Set<IForest> = new Set(pins.values());
    const seen: Set<IRoot> = new Set();
    function count(forests: Iterable<IForest>): number {
      let bytes: number = 0;
      for (const forest of forests)
        for (const root of forest.roots.values())
          if (!seen.has(root)) {
            seen.add(root);
            bytes += root.bytes;
          }
      return bytes;
    }
    const inputs: number = count(entries.values());
    return { retained: store.bytes, peak: store.peak, inputs, pinned: count(snapshots), snapshots: snapshots.size };
  }
  function idle(): void {
    if (active || writing) throw new Error("Compiler operation during an active transaction");
  }
  function snapshot(entry: string): IForest | undefined {
    if (closed) return;
    if (props.identity) {
      const current: string = props.identity(entry).compilerDigest;
      bundle ??= current;
      if (current !== bundle) {
        close();
        return;
      }
    }
    let forest: IForest | undefined = entries.get(entry);
    if (!forest) entries.set(entry, (forest = emptyForest()));
    return forest;
  }
  function submit(
    entry: string,
    change: readonly IAutoMovieDeclaration[] | IAutoMovieCompilerEdit,
  ): ReturnType<IDatabase["submit"]> {
    idle();
    const current: IForest | undefined = snapshot(entry);
    if (!current) return {
      success: false, value: null, errors: [finding("stale", [], [], entry,
        "A live compiler session", "The session closed or its compiler bundle changed.",
        "Open a fresh compiler session and resubmit the entry.")],
    };
    writing = true;
    try {
      const next: ReturnType<typeof stage> = stage(current, change);
      if (!next.success) return next;
      if (next.value === current) return { success: true, value: false };
      entries.set(entry, next.value);
      ++store.revision;
      return { success: true, value: true };
    } finally {
      writing = false;
    }
  }
  function pin(entry: string): ISourcePin {
    idle();
    const source: ISourcePin = {
      entry, release(): void {
        idle();
        pins.delete(source);
      },
    };
    const current: IForest | undefined = snapshot(entry);
    if (current) pins.set(source, current);
    store.handles.add(source);
    return source;
  }
  function bind(
    source: string | ISourcePin, locals: readonly IAutoMovieDeclaration[],
    parents: readonly IRoot[] = [],
    admission: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [],
  ): IBinding {
    const entry: string = typeof source === "string" ? source : source.entry;
    // A bound inline owner has its own identity. Capture it once, before a
    // caller can mutate its fields between requests on the same binding.
    const bound: IRoot[] = [...parents];
    for (const node of locals) bound.push(snapshotRoot(emptyForest(), node, [], admission, 0));
    // Sibling demands share one immutable overlay. A live edit replaces the
    // forest, and a retained binding must not keep an expired source alive.
    const overlays = bound.length ? new WeakMap<IForest, { forest: IForest; suffix: string }>() : undefined;
    let owner: IAutoMovieCompilerRequest | undefined;
    function run<Value, Kind extends string, Fallback = null>(
      site: IAutoMovieCompilerRequest.ISite,
      operation: (context: IAutoMovieCompilerQueryContext) =>
        IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>,
    ): IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind | AutoMovieCompilerFindingKind | "stale">, Fallback | null> {
      if (writing) idle();
      const current: IForest | undefined = snapshot(entry);
      const base: IForest | undefined = typeof source === "string" ? current : pins.get(source);
      if (!base || !current) return {
        success: false, value: null, errors: [finding("stale", site.segments ?? [], site.sources ?? [], entry,
          "A live compiler source", "This source was released.", "Open a fresh session or pin the current source.")],
      };
      let forest: IForest = base;
      let namespace: string = `${entry.length}:${entry}:${base === current ? "" : base.revision}`;
      const prepared = site.local ? undefined : overlays?.get(base);
      if (prepared) {
        forest = prepared.forest;
        namespace += prepared.suffix;
      } else if (bound.length || site.local) {
        const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = admission.length
          ? structuredClone(admission) : [];
        const identities: unknown[] = [];
        const local: IRoot | undefined = site.local && snapshotRoot(emptyForest(), site.local, site.segments ?? [], errors, 0);
        const overlaid: readonly IRoot[] = local ? [...bound, local] : bound;
        for (let i: number = 0; i < overlaid.length; ++i) {
          const entries: [string, string][] = [];
          for (const [name, field] of overlaid[i]!.node.fields) entries.push([name, field.digest]);
          identities.push(entries);
        }
        if (errors.length) return { success: false, value: null, errors };
        forest = overlayForest(base, overlaid);
        const suffix: string = digest(identities);
        if (!local) overlays?.set(base, { forest, suffix });
        namespace += suffix;
      }
      if (active) {
        if (forest === active.forest && namespace === active.namespace) {
          const result: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> =
            operation(active.context!);
          return report(forest, site, result);
        }
        const saved: IRequest = active;
        const frame: IFrame = { reads: [], changed: 0, durability: 2, untracked: false };
        const nested: IRequest = {
          store, entry, forest, namespace, stack: new Map(saved.stack), transient: saved.transient,
          admitted: saved.admitted, frame, owner: owner ?? saved.owner,
        };
        active = nested;
        try {
          nested.context = createContext(nested, frame);
          const result: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> =
            operation(nested.context);
          if (saved.frame) {
            saved.frame.durability = Math.min(saved.frame.durability, frame.durability);
            saved.frame.changed = Math.max(saved.frame.changed, frame.changed);
            if (frame.durability < 2 || frame.untracked) saved.frame.untracked = true;
          }
          return report(forest, site, result);
        } catch (error) {
          if (nested.refusal && error === nested.refusal)
            return { success: false, value: null, errors: [structuredClone(nested.refusal)] };
          throw error;
        } finally {
          nested.context = undefined;
          nested.names = undefined;
          active = saved;
        }
      }
      const frame: IFrame = { reads: [], changed: 0, durability: 2, untracked: false };
      const request: IRequest = {
        store, entry, forest, namespace, stack: new Map(), transient: new Set(), admitted: [], frame, owner,
      };
      active = request;
      store.peak = store.bytes;
      try {
        request.context = createContext(request, frame);
        const result: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> =
          operation(request.context);
        return report(forest, site, result);
      } catch (error) {
        if (request.refusal && error === request.refusal)
          return { success: false, value: null, errors: [structuredClone(request.refusal)] };
        throw error;
      } finally {
        request.context = undefined;
        request.names = undefined;
        try {
          trim(request);
        } finally {
          active = undefined;
        }
      }
    }
    return Object.assign(run, {
      extend(local: IAutoMovieDeclaration): IBinding {
        return bind(source, [local], bound, [...admission]);
      },
      setOwner(next: IAutoMovieCompilerRequest): void {
        owner = next;
      },
      observe<T>(name: string, operation: () => T): T {
        if (!store.observe) return operation();
        const current: IForest | undefined = typeof source === "string" ? entries.get(entry) : pins.get(source);
        const revision: number = current?.revision ?? store.revision;
        let complete: (() => void) | undefined;
        store.observe({ type: "service", name, entry, revision }, (close) => { complete = close; });
        try {
          return operation();
        } finally {
          complete?.();
        }
      },
    });
  }
  function close(): void {
    idle();
    closed = true;
    lifetime.abort();
    entries.clear();
    pins.clear();
    store.memos.clear();
    store.interned.clear();
    store.values = new WeakMap();
    store.allocations.clear();
    store.queries.clear();
    store.sieveHead = undefined;
    store.sieveTail = undefined;
    store.sieveHand = undefined;
    store.sieveCount = 0;
    store.bytes = 0;
    store.peak = 0;
  }
  function install<Key, Value, Kind extends string, Mode extends "content" | "occurrence">(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Mode>,
  ): (context: IAutoMovieCompilerQueryContext,
      key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
    ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null> {
    if (writing) idle();
    // A pinned view may first access this family after close. Let its request
    // report stale before dispatch, without repopulating the closed registry.
    if (closed) return (): never => { throw new Error("Closed compiler session"); };
    return register(store, (): IRequest | undefined => active, definition);
  }
  return { store, signal: lifetime.signal, memory, submit, bind, snapshot, pin, close, register: install };
}
