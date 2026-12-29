import {
  AutoMovieGeometryPlainContentOperations as Plain,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerDependency,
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
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import type { IFrame } from "./IFrame";
import type { IMemory } from "./IMemory";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IRequestPlan } from "./IRequestPlan";
import type { ISourcePin } from "./ISourcePin";
import type { IStore } from "./IStore";
import type { ITrace } from "./ITrace";
import { collectAdmissions } from "./collectAdmissions";
import { createContext } from "./createContext";
import { createStore } from "./createStore";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { dropOverlays } from "./dropOverlays";
import type { DeclarationKinds } from "./inputs/DeclarationKinds";
import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import type { InputKinds } from "./inputs/InputKinds";
import { admitRoot } from "./inputs/admitRoot";
import { emptyForest } from "./inputs/emptyForest";
import { snapshotRoot } from "./inputs/snapshotRoot";
import { stage } from "./inputs/stage";
import { layOver } from "./layOver";
import { matchLocalRoot } from "./matchLocalRoot";
import { observeWork } from "./observeWork";
import { ownerForests } from "./ownerForests";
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
        invalidate();
        return undefined;
      }
    }
    let forest: IForest | undefined = entries.get(entry);
    if (!forest) {
      forest = emptyForest(kinds, ++store.stamps, store.brands);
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
      if (next.value !== current) {
        store.isEdited = true;
        // An edition that nobody has asked counts for nothing.
        if (store.requests > store.editions.present)
          store.editions =
            { before: store.editions.present, present: store.requests };
      }
      // Edit findings can also belong to the live forest and every pin of it.
      const value = next.value !== current;
      return next.success
        ? { ...next, value }
        : { ...next, value, errors: structuredClone(next.errors) };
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
        if (pins.delete(source)) store.isEdited = true;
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
      locals.flatMap((node) => take(source, [], node, admission) ?? []),
      admission,
    );
  }

  /** The root of an inline declaration. One that lies there already, or did in the last request, is taken as it is. */
  function take(
    source: string | ISourcePin,
    bound: readonly IRoot[],
    local: IAutoMovieDeclaration,
    { errors, told }: IAdmission,
    segments: readonly (string | number)[] = [],
    current?: IForest,
  ): IRoot | undefined {
    const base: IForest | undefined = typeof source === "string"
      ? entries.get(source)
      : pins.get(source);
    const known: InputKinds = new WeakMap();
    if (!admitRoot(local, segments, errors, store.brands, known)) return undefined;
    const prior = base && matchLocalRoot(base, bound, local, known, current);
    if (prior?.match !== undefined) return prior.match;
    const beforeErrors: number = errors.length;
    const localTold: IAdmission["told"] = [];
    const root: IRoot = snapshotRoot(
      kinds,
      prior?.forest.collections ?? new Map(),
      local,
      segments,
      errors,
      localTold,
      store.brands,
      known,
    );
    if (errors.length > beforeErrors) told.push(...localTold);
    return root;
  }

  function bindRoots(
    source: string | ISourcePin,
    bound: readonly IRoot[],
    admission: IAdmission,
    entryOwner?: IAutoMovieCompilerRequest,
    plan?: IRequestPlan,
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
      if (!base || !current) {
        for (let i: number = 0; i < store.traces.length; ++i)
          store.traces[i]!.complete = false;
        return {
          success: false, value: null, errors: [finding("stale", site.segments ?? [], site.sources ?? [], entry,
            "A live compiler source", "This source was released.", "Open a fresh session or pin the current source.")],
        };
      }
      const errors: IAdmission["errors"] = admission.errors.length
        ? structuredClone(admission.errors)
        : [];
      const told: IAdmission["told"] = admission.told.length
        ? structuredClone(admission.told)
        : [];
      const outer: IRequest | undefined = active;
      const local = site.local &&
        take(source, bound, site.local, { errors, told }, site.segments, outer?.frame?.forest);
      if (errors.length) {
        for (let i: number = 0; i < store.traces.length; ++i)
          store.traces[i]!.complete = false;
        return { success: false, value: null, errors: [...errors, ...told] };
      }
      const laid: readonly IRoot[] = local ? [...bound, local] : bound;
      const place: IPlace = {
        entry,
        view: `${entry.length}:${entry}:${base === current ? "" : base.stamp}`,
        base,
        forest: base,
        chain: [],
        owner,
        entryOwner: bound.length ? entryOwner : owner,
      };
      if (outer?.frame?.edges) {
        const frame: IFrame = openInside(
          outer,
          outer.frame,
          place,
          bound,
          local,
        );
        return report(frame.forest, site, enter(outer, frame, operation));
      }
      const request: IRequest = outer ?? {
        store, number: ++store.requests, base, bases: new Set(), running: new Map(),
        aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
        ...(plan !== undefined && { plan }),
      };
      if (!outer) {
        active = request;
        store.peak = store.bytes;
      }
      request.bases.add(base);
      try {
        const seen: IPlace = layOver(request, place, laid);
        const trackedAdmissions = seen.forest.admissions.size > 0
          ? { roots: new Set<string>(), records: new Set<IRecord>() }
          : undefined;
        const frame: IFrame = {
          ...seen,
          start: seen,
          inner: [],
          inputScope: frameInputScope(seen.forest.stamp, []),
          requestUse: { used: false },
          edges: null,
          called: new Map(),
          inputs: new Map(),
          lent: new Set(),
          ...(trackedAdmissions !== undefined && { admissions: trackedAdmissions }),
        };
        const reported = report(frame.forest, site, enter(request, frame, operation));
        const retained = trackedAdmissions !== undefined
          ? collectAdmissions(frame.forest, trackedAdmissions.roots, trackedAdmissions.records)
          : [];
        // The accepted input digest does not describe a refused replacement.
        if (retained.length)
          for (const trace of store.traces) trace.complete = false;
        return tell(retained, reported);
      } catch (error) {
        if (request.refusal && error === request.refusal)
          return { success: false, value: null, errors: [structuredClone(request.refusal)] };
        throw error;
      } finally {
        if (!outer) finish(request);
      }
    }

    return Object.assign(run, {
      entry,
      pinned: typeof source !== "string",
      isClosed: (): boolean => false,
      extend(local: IAutoMovieDeclaration): IBinding {
        const next: IAdmission = {
          errors: [...admission.errors],
          told: [...admission.told],
        };
        const root = take(source, bound, local, next);
        return bindRoots(source, root ? [...bound, root] : bound, next, entryOwner ?? owner, plan);
      },
      withPlan(nextPlan: IRequestPlan | undefined): IBinding {
        return bindRoots(source, bound, admission, entryOwner ?? owner, nextPlan);
      },
      setOwner(next: IAutoMovieCompilerRequest): void {
        owner = next;
      },
      observe<T>(name: string, operation: () => T): T {
        if (!store.observe) return operation();
        const forest: IForest | undefined = typeof source === "string"
          ? entries.get(entry)
          : pins.get(source);
        return observeWork(
          store,
          { type: "service", name, entry, revision: forest?.revision ?? 0 },
          operation,
        );
      },
      trace<Value>(
        operation: (request: IAutoMovieCompilerRequest) => Value,
      ): {
        readonly value: Value;
        readonly dependency: IAutoMovieCompilerDependency;
      } {
        const live: IForest | undefined = typeof source === "string"
          ? snapshot(entry)
          : (snapshot(entry) !== undefined ? pins.get(source) : undefined);
        const collector: ITrace = {
          depth: store.recordDepth,
          inputs: new Set(),
          records: new Set(),
          complete:
            live !== undefined &&
            admission.errors.length === 0 &&
            store.providerIdentity.complete,
        };
        const parent: ITrace | undefined = store.traces[store.traces.length - 1];
        store.traces.push(collector);
        let value: Value;
        try {
          value = operation(owner!);
        } finally {
          store.traces.pop();
          // A caller can catch an exception after reading part of the result.
          if (parent !== undefined) {
            if (!collector.complete) parent.complete = false;
            for (const token of collector.inputs) parent.inputs.add(token);
            for (const rec of collector.records) parent.records.add(rec);
          }
        }
        if (!collector.complete) {
          return { value, dependency: { complete: false, digest: null } };
        }
        const recordDigests: string[] = [];
        for (const rec of collector.records) {
          const dep: IAutoMovieCompilerDependency = dependencyOfRecord(store, rec);
          if (!dep.complete || dep.digest === null) {
            if (parent !== undefined) parent.complete = false;
            return { value, dependency: { complete: false, digest: null } };
          }
          recordDigests.push(dep.digest);
        }
        const inputTokens: string[] = [...collector.inputs];
        inputTokens.sort(AutoMovieGeometryText.compareCodeUnits);
        recordDigests.sort(AutoMovieGeometryText.compareCodeUnits);
        const codeVersion: string = store.codeVersion?.(entry) ?? "";
        const digest: string = Plain.digestPlainContent([
          codeVersion,
          store.providerIdentity.digest ?? "",
          inputTokens,
          recordDigests,
        ]);
        return { value, dependency: { complete: true, digest } };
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
      before.view === frame.view &&
      before.admissions === frame.admissions &&
      before.inputScope === frame.inputScope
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
      if (!closed) trim(request, ownerForests(entries, pins));
    } finally {
      for (const base of request.bases) dropOverlays(base, request.number);
      active = undefined;
      if (closed) clearStore();
    }
  }

  function clearStore(): void {
    store.records.clear();
    store.beside.clear();
    store.charges.clear();
    store.kept.clear();
    store.opaqueKept.clear();
    store.partDigests.clear();
    store.queries.clear();
    store.handles = new WeakSet();
    store.verifiedPlain = new WeakMap();
    store.immutable = new WeakSet();
    store.identities = new WeakMap();
    store.nextIdentity = 0;
    store.bytes = 0;
    store.peak = 0;
  }

  function invalidate(): void {
    closed = true;
    lifetime.abort();
    entries.clear();
    pins.clear();
    if (!active && !writing) clearStore();
  }

  function close(): void {
    idle();
    invalidate();
  }

  function install<Key, Value, Kind extends string, Fallback>(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
    installation?: string,
  ): ReturnType<typeof register<Key, Value, Kind, Fallback>> {
    if (writing) idle();
    // A family may be asked for the first time after the session closed. Its request
    // tells that before anything is called.
    if (closed)
      return (): never => {
      throw new Error("Closed compiler session");
    };
    return register(
      store,
      (): IRequest | undefined => active,
      definition,
      installation,
    );
  }

  function scopeRegistry(installation: string): IAutoMovieCompilerRegistry {
    return {
      register: (definition) => install(definition, installation),
    };
  }

  function seen(context: IAutoMovieCompilerQueryContext): IPlace {
    if (!active?.frame || active.context !== context)
      throw new Error("Foreign or expired compiler context");
    return active.frame;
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
    register: (definition) => install(definition),
    scopeRegistry,
    seen,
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
  told: readonly IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
  result: IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind>, Fallback>,
): IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind | AutoMovieCompilerFindingKind>, Fallback | null> {
  if (!told.length) return result;
  return result.success
    ? {
        success: false,
        value: result.value as unknown as Fallback | null,
        errors: [...told],
        ...(result.warnings ? { warnings: result.warnings } : {}),
      }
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
  bound: readonly IRoot[],
  explicitLocal: IRoot | undefined,
): IFrame {
  const { start }: IFrame = frame;
  if (start.view !== place.view && !start.view.startsWith(`${place.view}|`))
    throw new Error("A computation may read only the declarations of its own request");
  // Strip only the inherited bound prefix already present at the start of `start.chain`;
  // never strip an explicit `site.local` overlay, even when it matches an earlier bound root
  // shadowed by a later root in `start.chain`.
  let prefix: number = 0;
  while (
    prefix < bound.length &&
    prefix < start.chain.length &&
    bound[prefix] === start.chain[prefix]
  )
    ++prefix;
  const tail: readonly IRoot[] = bound.slice(prefix);
  const inner: readonly IRoot[] = explicitLocal
    ? [...tail, explicitLocal]
    : tail;
  const seen: IPlace = layOver(request, start, inner);
  return {
    ...seen,
    owner: place.owner ?? start.owner,
    start,
    inner,
    inputScope: frameInputScope(seen.forest.stamp, inner),
    requestUse: frame.requestUse,
    edges: frame.edges,
    called: frame.called,
    inputs: frame.inputs,
    lent: frame.lent,
  };
}

/** Length-prefixed forest stamp and ordered overlay provenance key. */
function frameInputScope(stamp: number, inner: readonly IRoot[]): string {
  const raw: string = inner.length === 0
    ? String(stamp)
    : `${stamp}|${inner.map((r) => `${r.key.length}:${r.key}=${r.content}`).join(",")}`;
  return `${raw.length}:${raw}`;
}
