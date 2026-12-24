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
import { finding } from "../diagnostics/finding";
import { report } from "../diagnostics/report";
import { DECLARATION_KINDS } from "../session/DECLARATION_KINDS";
import type { IAnswer } from "./IAnswer";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import type { IDefinition } from "./IDefinition";
import type { IFrame } from "./IFrame";
import type { IMemory } from "./IMemory";
import type { IPlace } from "./IPlace";
import type { IQuery } from "./IQuery";
import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { ISourcePin } from "./ISourcePin";
import type { IStore } from "./IStore";
import { collectInputs } from "./collectInputs";
import { createContext } from "./createContext";
import { createStore } from "./createStore";
import { dropOverlays } from "./dropOverlays";
import { findRecord } from "./findRecord";
import { inputHolds } from "./inputHolds";
import type { DeclarationKinds } from "./inputs/DeclarationKinds";
import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import { emptyForest } from "./inputs/emptyForest";
import { snapshotRoot } from "./inputs/snapshotRoot";
import { stage } from "./inputs/stage";
import { layOver } from "./layOver";
import { observeWork } from "./observeWork";
import { placeAnswer } from "./placeAnswer";
import { readInput } from "./readInput";
import { register } from "./register";
import { trim } from "./trim";

/**
 * Open the declarations and the answers of a session.
 *
 * @param kinds The kinds of declaration that it takes. Nothing below names one.
 */
export function createDatabase(
  props: AutoMovieCompiler.IProps = {},
  kinds: DeclarationKinds = DECLARATION_KINDS,
): IDatabase {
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
    return {
      retained: store.bytes,
      peak: store.peak,
      inputs,
      pinned: count(snapshots),
      snapshots: snapshots.size,
    };
  }

  function idle(): void {
    if (active || writing)
      throw new Error("Compiler operation during an active transaction");
  }

  function snapshot(entry: string): IForest | undefined {
    if (closed) return undefined;
    if (props.identity) {
      const current: string = props.identity(entry).compilerDigest;
      bundle ??= current;
      if (current !== bundle) {
        close();
        return undefined;
      }
    }
    let forest: IForest | undefined = entries.get(entry);
    if (!forest) {
      forest = emptyForest(kinds, ++store.stamps);
      entries.set(entry, forest);
    }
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
      const next: ReturnType<typeof stage> = stage(
        current,
        change,
        ++store.stamps,
      );
      entries.set(entry, next.value);
      return { ...next, value: next.value !== current };
    } finally {
      writing = false;
    }
  }

  function pin(entry: string): ISourcePin {
    idle();
    const source: ISourcePin = {
      entry,
      release(): void {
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
    source: string | ISourcePin,
    locals: readonly IAutoMovieDeclaration[],
  ): IBinding {
    const admission: IAdmission = { errors: [], told: [] };
    return bindRoots(
      source,
      locals.map((node): IRoot =>
        snapshotRoot(kinds, new Map(), node, [], admission.errors, admission.told),
      ),
      admission,
    );
  }

  function bindRoots(
    source: string | ISourcePin,
    bound: readonly IRoot[],
    admission: IAdmission,
  ): IBinding {
    const entry: string = typeof source === "string" ? source : source.entry;
    let owner: IAutoMovieCompilerRequest | undefined;

    function run<Value, Kind extends string, Fallback = null>(
      site: IAutoMovieCompilerRequest.ISite,
      operation: (context: IAutoMovieCompilerQueryContext) =>
        IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>,
    ): IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind | AutoMovieCompilerFindingKind | "stale">, Fallback | null> {
      if (writing) idle();
      const current: IForest | undefined = snapshot(entry);
      const base: IForest | undefined = typeof source === "string"
        ? current
        : pins.get(source);
      if (!base || !current) return {
        success: false, value: null, errors: [finding("stale", site.segments ?? [], site.sources ?? [], entry,
          "A live compiler source", "This source was released.", "Open a fresh session or pin the current source.")],
      };
      const { errors, told }: IAdmission = structuredClone(admission);
      const local: IRoot | undefined = site.local &&
        snapshotRoot(kinds, new Map(), site.local, site.segments ?? [], errors, told);
      if (errors.length) return { success: false, value: null, errors: [...errors, ...told] };
      const laid: readonly IRoot[] = local ? [...bound, local] : bound;
      const place: IPlace = {
        entry,
        view: `${entry.length}:${entry}:${base === current ? "" : base.stamp}`,
        base,
        forest: base,
        chain: [],
        owner,
      };
      const outer: IRequest | undefined = active;
      if (outer?.frame?.edges) {
        const frame: IFrame = openInside(outer, outer.frame, place, laid);
        return tell(told, report(frame.forest, site, enter(outer, frame, operation)));
      }
      const request: IRequest = outer ?? {
        store, number: ++store.requests, base, bases: new Set(), running: new Map(),
        aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
      };
      if (!outer) {
        active = request;
        store.peak = store.bytes;
      }
      request.bases.add(base);
      try {
        const seen: IPlace = layOver(request, place, laid);
        const frame: IFrame = {
          ...seen,
          start: seen,
          inner: [],
          edges: null,
          called: new Map(),
        };
        return tell(told, report(frame.forest, site, enter(request, frame, operation)));
      } catch (error) {
        if (request.refusal && error === request.refusal)
          return { success: false, value: null, errors: [structuredClone(request.refusal)] };
        throw error;
      } finally {
        if (!outer) finish(request);
      }
    }

    return Object.assign(run, {
      extend(local: IAutoMovieDeclaration): IBinding {
        const next: IAdmission = {
          errors: [...admission.errors],
          told: [...admission.told],
        };
        return bindRoots(
          source,
          [...bound, snapshotRoot(kinds, new Map(), local, [], next.errors, next.told)],
          next,
        );
      },
      setOwner(next: IAutoMovieCompilerRequest): void {
        owner = next;
      },
      observe<T>(name: string, operation: () => T): T {
        const forest: IForest | undefined = typeof source === "string"
          ? entries.get(entry)
          : pins.get(source);
        return observeWork(
          store,
          { type: "service", name, entry, revision: forest?.revision ?? 0 },
          operation,
        );
      },
    });
  }

  /** Run an operation in a frame and go back to the one before. */
  function enter<Result>(
    request: IRequest, frame: IFrame, operation: (
      context: IAutoMovieCompilerQueryContext,
    ) => Result,
  ): Result {
    const { frame: before, context }: IRequest = request;
    if (
      context &&
      before?.forest === frame.forest &&
      before.view === frame.view
    )
      return operation(context);
    try {
      request.frame = frame;
      request.context = createContext(request, frame);
      return operation(request.context);
    } finally {
      request.frame = before;
      request.context = context;
    }
  }

  function finish(request: IRequest): void {
    request.names = undefined;
    try {
      trim(request);
    } finally {
      for (const base of request.bases) dropOverlays(base, request.number);
      active = undefined;
    }
  }

  function close(): void {
    idle();
    closed = true;
    lifetime.abort();
    entries.clear();
    pins.clear();
    store.records.clear();
    store.beside.clear();
    store.charges.clear();
    store.queries.clear();
    store.newest = undefined;
    store.oldest = undefined;
    store.hand = undefined;
    store.queued = 0;
    store.bytes = 0;
    store.peak = 0;
  }

  function install<Key, Value, Kind extends string, Fallback>(
    definition: IDefinition<Key, Value, Kind, Fallback>,
  ): ReturnType<typeof register<Key, Value, Kind, Fallback>> {
    if (writing) idle();
    // A family may be asked for the first time after the session closed. Its request
    // tells that before anything is called.
    if (closed)
      return (): never => {
      throw new Error("Closed compiler session");
    };
    return register(store, (): IRequest | undefined => active, definition);
  }

  function openOf(
    context: IAutoMovieCompilerQueryContext,
  ): { readonly request: IRequest; readonly frame: IFrame } {
    if (!active?.frame || active.context !== context)
      throw new Error("Foreign or expired compiler context");
    return { request: active, frame: active.frame };
  }

  function queryOf(name: string): IQuery {
    const query: IQuery | undefined = store.queries.get(name);
    if (!query) throw new Error("Unknown compiler query: " + name);
    return query;
  }

  function inputsOf(
    context: IAutoMovieCompilerQueryContext,
    name: string,
    input: unknown,
  ): readonly IRead[] {
    const { frame } = openOf(context);
    const query: IQuery = queryOf(name);
    const record: IRecord | undefined =
      findRecord(
        store,
        query,
        frame,
        readInput(store, query, { input }),
      );
    if (!record) throw new Error("Nothing was computed: " + name);
    return collectInputs(record);
  }

  function adopt(
    context: IAutoMovieCompilerQueryContext,
    props: Parameters<IDatabase["adopt"]>[1],
  ): boolean {
    const { request, frame } = openOf(context);
    const query: IQuery = queryOf(props.name);
    if (!props.reads.every((read) => inputHolds(frame.forest, read, request)))
      return false;
    const answer: IAnswer | undefined = props.answer();
    if (!answer) return false;
    placeAnswer(request, query, frame, {
      asked: readInput(store, query, { input: props.input }),
      answer,
      reads: props.reads,
    });
    return true;
  }

  return {
    store,
    signal: lifetime.signal,
    memory,
    submit,
    bind,
    snapshot,
    pin,
    close,
    register: install,
    seen: (context): IPlace => openOf(context).frame,
    inputsOf,
    adopt,
  };
}

/** What was found in inline declarations as they were taken. */
interface IAdmission {
  /** It makes a declaration unreadable, so nothing runs. */
  readonly errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[];

  /** It leaves the declaration as it is, and stands beside the answer. */
  readonly told: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[];
}

/** Hand on an answer with what was told of the declarations that it read. */
function tell<Value, Kind extends string, Fallback>(
  told: IAdmission["told"],
  result: IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind>, Fallback>,
): IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind | AutoMovieCompilerFindingKind>, Fallback> {
  if (!told.length) return result;
  return result.success
    ? { ...result, warnings: [...told.map((one) => ({ ...one, severity: "warning" as const })), ...(result.warnings ?? [])] }
    : { ...result, errors: [...told, ...result.errors] };
}

/**
 * Open a request that a running computation makes. It writes down its reads for the
 * same computation. It sees what the computation saw when it began, with the inline
 * declarations over it that are new, so a kept answer can be tested without it.
 */
function openInside(
  request: IRequest,
  frame: IFrame,
  place: IPlace,
  laid: readonly IRoot[],
): IFrame {
  const { start }: IFrame = frame;
  if (start.view !== place.view && !start.view.startsWith(`${place.view}|`))
    throw new Error("A computation may read only the declarations of its own request");
  const inner: readonly IRoot[] = laid.filter(
    (root) => !start.chain.includes(root),
  );
  const seen: IPlace = layOver(request, start, inner);
  return {
    ...seen,
    owner: place.owner ?? start.owner,
    start,
    inner,
    edges: frame.edges,
    called: frame.called,
  };
}
