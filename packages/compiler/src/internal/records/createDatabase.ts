import { AutoMovieGeometryText } from "@automovie/geometry";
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
import { sessionKinds } from "../session/sessionKinds";
import { Frame } from "./Frame";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import type { IFrame } from "./IFrame";
import type { IMemory } from "./IMemory";
import type { IPlace } from "./IPlace";
import type { IRequest } from "./IRequest";
import type { IRequestPlan } from "./IRequestPlan";
import type { ISourcePin } from "./ISourcePin";
import type { IStore } from "./IStore";
import type { ITrace } from "./ITrace";
import { NO_OWNERS } from "./NO_OWNERS";
import { changeOwners } from "./changeOwners";
import { collectAdmissions } from "./collectAdmissions";
import { createContext } from "./createContext";
import { createStore } from "./createStore";
import { describeSession } from "./describeSession";
import { digestContent } from "./digestContent";
import { dropOverlays } from "./dropOverlays";
import { forgetOwners } from "./forgetOwners";
import type { DeclarationKinds } from "./inputs/DeclarationKinds";
import type { IForest } from "./inputs/IForest";
import type { IRoot } from "./inputs/IRoot";
import type { IRootEdit } from "./inputs/IRootEdit";
import type { InputKinds } from "./inputs/InputKinds";
import { admissionBytes } from "./inputs/admissionBytes";
import { admitRoot } from "./inputs/admitRoot";
import { emptyForest } from "./inputs/emptyForest";
import { measureEdit } from "./inputs/measureEdit";
import { snapshotRoot } from "./inputs/snapshotRoot";
import { stage } from "./inputs/stage";
import { layOver } from "./layOver";
import { measureChangeOwners } from "./measureChangeOwners";
import { markHandle } from "./markHandle";
import { matchLocalRoot } from "./matchLocalRoot";
import { observeWork } from "./observeWork";
import { ownerForests } from "./ownerForests";
import { publicationCopies } from "./publicationCopies";
import { register } from "./register";
import { replaceOwners } from "./replaceOwners";
import { releaseAll } from "./releaseAll";
import { requestTrial } from "./requestTrial";
import { sampleSession } from "./sampleSession";
import { scopedDeclarationKey } from "./scopedDeclarationKey";
import { sharedBytes } from "./sharedBytes";
import { trim } from "./trim";

/**
 * Open the declarations and the answers of a session.
 *
 * @param kinds The kinds of declaration that it takes, or how to build them.
 *   Nothing below names one. They are built when a declaration first needs them.
 */
export function createDatabase(
  props: AutoMovieCompiler.IProps = {},
  kinds: DeclarationKinds | (() => DeclarationKinds) = () => sessionKinds([]),
): IDatabase {
  const store: IStore = createStore(props);
  let registered: DeclarationKinds | undefined;
  const openKinds = (): DeclarationKinds =>
    (registered ??= typeof kinds === "function" ? kinds() : kinds);
  const identify = props.identity;
  const lifetime: AbortController = new AbortController();
  const entries: Map<string, IForest> = new Map();
  const pins: Map<ISourcePin, IForest> = new Map();
  const snapshots = new Map<IForest, { readonly entry: string; readers: number }>();
  const overlayOwners = new Map<IForest, ReadonlyMap<object, number>>();
  // Each entry owns its root snapshots. Only a pin of that entry can
  // share an earlier root with the current generation or another pin.
  let inputs = 0;
  let pinMemory: Pick<IMemory, "pinned" | "snapshots"> | undefined;
  let active: IRequest | undefined;
  let writing: boolean = false;
  let closed: boolean = false;

  function memory(trial?: IStore["activeTrial"]): IMemory {
    pinMemory ??= { pinned: pinnedBytes(trial), snapshots: snapshots.size };
    return { retained: store.bytes, peak: store.peak, inputs, ...pinMemory };
  }

  function releasedByOwners(owners: ReadonlyMap<object, number>, trial: NonNullable<IStore["activeTrial"]>): number {
    const refs = new Map<object, number>();
    const releases: (() => void)[] = [];
    const pending: object[] = [];
    let bytes = 0;
    const take = (owner: object): void => {
      if (!trial.debit("dependencies")) trial.checkpoint?.("accepting an edit");
      const held = store.charges.get(owner);
      if (!held) return;
      const prior = refs.get(owner);
      if (prior === 0) return;
      if (prior === undefined) releases.push(trial.reserve(16));
      const remaining = (prior ?? held.references) - 1;
      refs.set(owner, remaining);
      if (remaining > 0) return;
      bytes += held.bytes;
      if (held.direct) bytes += (held.direct.size - 1) * 16;
      if (held.children && held.children.size > 1) {
        bytes += (held.children.size - 1) * 16;
        releases.push(trial.reserve(8 * (held.children.size - 1)));
        for (const child of held.children.keys())
          if (child !== owner) pending.push(child);
      }
    };
    try {
      for (const owner of owners.keys()) take(owner);
      while (pending.length) take(pending.pop()!);
      return bytes;
    } finally {
      releaseAll(releases);
    }
  }

  function pinnedBytes(trial?: IStore["activeTrial"], replacement?: { entry: string; next: IForest }): number {
    // Sampling after close or refusal must still settle the session. During
    // admission a refused scan must stop before the generation is installed.
    function visit(): void {
      if (trial && !trial.debit("dependencies") && replacement)
        trial.checkpoint?.("measuring pinned declarations");
    }
    let pinned = 0;
    let seen: Set<object> | undefined;
    for (const [forest, { entry: owner }] of snapshots) {
      visit();
      const current = owner === replacement?.entry ? replacement.next : entries.get(owner);
      if (current?.admissions !== forest.admissions) {
        for (const [key, items] of forest.admissions) {
          visit();
          if (current?.admissions.get(key) === items || seen?.has(items)) continue;
          (seen ??= new Set()).add(items);
          pinned += admissionBytes(items);
        }
      }
      if (current?.roots === forest.roots) continue;
      for (const root of forest.roots.values()) {
        visit();
        if (current?.roots.get(root.key) === root || seen?.has(root)) continue;
        seen ??= new Set();
        seen.add(root);
        pinned += root.bytes;
      }
    }
    return pinned;
  }

  function idle(): void {
    if (active || writing)
      throw new Error("Compiler operation during an active transaction");
  }

  function snapshot(entry: string): IForest | undefined {
    try {
      if (closed) return undefined;
      const identity = identify?.(entry);
      if (identity) {
        const current: string = describeSession(identity);
        if (closed) return undefined;
        store.bundle ??= current;
        if (store.changedBundle || current !== store.bundle) {
          invalidate();
          return undefined;
        }
      }
      let forest: IForest | undefined = entries.get(entry);
      if (!forest) {
        forest = emptyForest(openKinds(), ++store.stamps, store.brands);
        entries.set(entry, forest);
      }
      const digest: string | undefined = identity?.productionDigest;
      if (digest !== undefined && digest !== forest.production?.digest) {
        // An external module can change without submitting a declaration edit.
        // Disconnect the previous generation before a new caller can join it.
        const obsolete: AbortController | undefined = forest.jobs;
        forest.production = { digest };
        delete forest.jobs;
        if (obsolete) {
          obsolete.abort();
          return entries.get(entry);
        }
      }
      return forest;
    } catch (error) {
      if (active?.frame?.edges) active.frame.reads.caught = true;
      for (const trace of store.traces) trace.complete = false;
      throw error;
    }
  }

  function submit(
    entry: string,
    change: readonly IAutoMovieDeclaration[] | IAutoMovieCompilerEdit,
    replaceCollection?: "part-model",
  ): ReturnType<IDatabase["submit"]> {
    idle();
    const current: IForest | undefined = snapshot(entry);
    function stale(): ReturnType<IDatabase["submit"]> {
      return {
        success: false, value: null, errors: [finding("stale", [], [], entry,
          "A live compiler session", "The session closed or its compiler bundle changed.",
          "Open a fresh compiler session and resubmit the entry.")],
      };
    }
    if (!current) return stale();
    const generation = current.production;
    let trial: IStore["activeTrial"];
    let meter: ReturnType<typeof measureEdit> | undefined;
    writing = true;
    try {
      trial = requestTrial(store);
      meter = trial && measureEdit(trial);
      meter?.debit("operations");
      if (trial) sampleSession(trial, store, memory);
      const edits: IRootEdit[] = [];
      const next: ReturnType<typeof stage> = stage(
        current,
        change,
        ++store.stamps,
        edits,
        meter,
        replaceCollection,
      );
      if (closed || (store.codeVersion &&
          (snapshot(entry) !== current || current.production !== generation))) return stale();
      using publication = !next.success && trial ? publicationCopies(trial) : undefined;
      const detachedErrors = !next.success
        ? (publication ? publication.clone(next.errors) : structuredClone(next.errors))
        : undefined;
      const ownersChanged = next.value !== current && !Array.isArray(change) &&
        current.admissions === next.value.admissions;
      if (ownersChanged && trial) measureChangeOwners(store, edits, trial);
      let projectedPins: number | undefined;
      const projectedInputs = next.value === current ? inputs : inputs + next.value.bytes - current.bytes;
      if (trial) {
        // Accepted root bytes include the copied binary data that the edit meter held.
        meter?.release();
        const forgetIndex = next.value !== current &&
          (Array.isArray(change) || current.admissions !== next.value.admissions ||
            (ownersChanged && edits.some(({ before, after }) =>
              !before || !after || before.node.type !== after.node.type)));
        const indexBytes = forgetIndex && store.ownerIndex
          ? (store.charges.get(store.ownerIndex)?.bytes ?? 0)
          : 0;
        const overlay = next.value !== current && !snapshots.has(current)
          ? overlayOwners.get(current)
          : undefined;
        const overlayBytes = overlay ? releasedByOwners(overlay, trial) : 0;
        const released = indexBytes + overlayBytes;
        projectedPins = next.value === current ? memory(trial).pinned :
          pinnedBytes(trial, { entry, next: next.value });
        const base = projectedInputs + projectedPins + (store.trialWorkspace ?? 0) - sharedBytes(store);
        const settled = base + store.bytes - released;
        // New inputs and the old index/overlays overlap until retirement.
        const transient = settled + released;
        store.trialOwner ??= Object.freeze({});
        trial.sample("retained", settled, store.trialOwner, transient);
      }
      trial?.checkpoint?.("accepting an edit");
      if (closed || (trial && store.codeVersion &&
          (snapshot(entry) !== current || current.production !== generation))) return stale();
      entries.set(entry, next.value);
      if (next.value !== current) {
        inputs += next.value.bytes - current.bytes;
        if (snapshots.size && (next.value.roots !== current.roots || next.value.admissions !== current.admissions))
          pinMemory = projectedPins === undefined ? undefined : { pinned: projectedPins, snapshots: snapshots.size };
        if (Array.isArray(change) || current.admissions !== next.value.admissions) forgetOwners(store);
        else if (ownersChanged) changeOwners(store, edits, undefined);
        store.isEdited = true;
        // An edition that nobody has asked counts for nothing.
        if (store.requests > store.editions.present)
          store.editions =
            { before: store.editions.present, present: store.requests };
        // Invalidate only callers which entered through the replaced
        // generation. A joined job can still have other live subscribers.
        current.jobs?.abort();
        delete current.jobs;
        retireOverlays(current);
      }
      // Edit findings can also belong to the live forest and every pin of it.
      const value = next.value !== current;
      if (next.success) return { ...next, value };
      return { ...next, value, errors: detachedErrors! };
    } finally {
      writing = false;
      if (closed) clearStore();
      try {
        meter?.release();
      } finally {
        if (trial) sampleSession(trial, store, memory);
      }
    }
  }

  function pin(entry: string): ISourcePin {
    idle();
    const source: ISourcePin = {
      entry,
      release(): void {
        idle();
        const pinned: IForest | undefined = pins.get(source);
        if (pinned) {
          pins.delete(source);
          if (--snapshots.get(pinned)!.readers === 0) {
            snapshots.delete(pinned);
            pinMemory = undefined;
            forgetOwners(store);
            store.isEdited = true;
            if (entries.get(entry) !== pinned) retireOverlays(pinned);
          }
          if (store.trial) sampleSession(requestTrial(store), store, memory);
        }
      },
    };
    const current: IForest | undefined = snapshot(entry);
    if (current) {
      pins.set(source, current);
      const held = snapshots.get(current);
      if (held) ++held.readers;
      else {
        snapshots.set(current, { entry, readers: 1 });
        pinMemory = undefined;
      }
    }
    try {
      if (store.trial) sampleSession(requestTrial(store), store, memory);
      markHandle(store.handles, source);
    } catch (error) {
      if (current && pins.delete(source) && --snapshots.get(current)!.readers === 0) {
        snapshots.delete(current);
        pinMemory = undefined;
      }
      throw error;
    }
    return source;
  }

  // External reloads and pins have strict generations. A local declaration
  // may be read again after an edit, retaining both versions in the digest.
  function observeSource(trace: ITrace, source: string | ISourcePin, forest: IForest): void {
    const generation = typeof source === "string" ? forest.production ?? lifetime : forest.stamp;
    const previous = trace.sources.get(source);
    if (previous === undefined) trace.sources.set(source, generation);
    else if (previous !== generation) trace.complete = false;
  }

  function bind(
    source: string | ISourcePin,
    locals: readonly IAutoMovieDeclaration[],
  ): IBinding {
    const admission: IAdmission = { errors: [], told: [] };
    const trial = locals.length ? (active ? store.activeTrial : requestTrial(store)) : undefined;
    return bindRoots(
      source,
      locals.flatMap((node) => take(source, [], node, admission, trial) ?? []),
      admission,
    );
  }

  /** The root of an inline declaration. One that lies there already, or did in the last request, is taken as it is. */
  function take(
    source: string | ISourcePin,
    bound: readonly IRoot[],
    local: IAutoMovieDeclaration,
    { errors, told }: IAdmission,
    trial: IStore["activeTrial"],
    segments: readonly (string | number)[] = [],
    current?: IForest,
  ): IRoot | undefined {
    const base: IForest | undefined = typeof source === "string"
      ? entries.get(source)
      : pins.get(source);
    const known: InputKinds = new WeakMap();
    const name = admitRoot(local, segments, errors, store.brands, known);
    if (!name) return undefined;
    const meter = trial && measureEdit(trial);
    try {
      const prior = base && matchLocalRoot(base, bound, local, known, name, current, meter);
      if (prior?.match !== undefined) return prior.match;
      const beforeErrors: number = errors.length;
      const localTold: IAdmission["told"] = [];
      const root: IRoot = snapshotRoot(
        openKinds(),
        prior?.forest.collections ?? new Map(),
        local,
        segments,
        errors,
        localTold,
        store.brands,
        known,
        name,
        prior?.key,
        meter,
      );
      if (errors.length > beforeErrors) told.push(...localTold);
      return root;
    } finally {
      meter?.release();
    }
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
      function stale(): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<"stale">> {
        if (active?.frame?.edges) active.frame.reads.caught = true;
        for (let i: number = 0; i < store.traces.length; ++i)
          store.traces[i]!.complete = false;
        // A live session can still pin the entry again. A closed one or another program cannot.
        return {
          success: false, value: null, errors: [finding("stale", site.segments ?? [], site.sources ?? [], entry,
            "A live compiler source",
            current ? "This source was released." : "The session closed or its compiler bundle changed.",
            current ? "Open a fresh session or pin the current source." : "Open a fresh compiler session.")],
        };
      }
      if (!base || !current) return stale();
      const generation = current.production;
      const trace = store.traces.at(-1);
      if (trace?.complete) observeSource(trace, source, base);
      const archive = store.archive;
      if (archive && typeof source === "string" && !archive.sources.has(entry))
        archive.sources.set(entry, generation ?? current.stamp);
      const outer: IRequest | undefined = active;
      const trial = outer ? store.activeTrial : requestTrial(store);
      using owned = !outer && trial ? publicationCopies(trial) : undefined;
      const publication = outer?.publication ?? owned;
      const errors: IAdmission["errors"] = admission.errors.length
        ? (publication ? publication.clone(admission.errors) : structuredClone(admission.errors))
        : [];
      const told: IAdmission["told"] = admission.told.length
        ? (publication ? publication.clone(admission.told) : structuredClone(admission.told))
        : [];
      trial?.debit("operations");
      const declaration = site.local;
      const local = declaration &&
        take(source, bound, declaration, { errors, told }, trial, site.segments, outer?.frame?.forest);
      if (errors.length) {
        trial?.checkpoint?.("admitting a request");
        if (outer?.frame?.edges) outer.frame.reads.caught = true;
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
        const nested = report(frame.forest, site, enter(outer, frame, operation), local?.node ?? null, publication);
        trial?.checkpoint?.("delivering a nested report");
        return nested;
      }
      const request: IRequest = outer ?? {
        store, number: ++store.requests, base, bases: new Set(), running: new Map(),
        aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
        ...(publication && { publication }),
        ...(plan !== undefined && { plan }),
      };
      if (!outer) {
        active = request;
        if (trial) {
          store.activeTrial = trial;
        }
        store.peak = store.bytes;
        // After opening or complete eviction no answer predates this request.
        // The first sparse edit is still inside the undo grace period.
        if (!store.records.size) store.oldest = request.number;
      }
      request.bases.add(base);
      let result: IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind | AutoMovieCompilerFindingKind>, Fallback | null> | undefined;
      let refused: IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind | AutoMovieCompilerFindingKind>, Fallback | null> | undefined;
      try {
        if (!outer && trial) sampleSession(trial, store, memory);
        const seen: IPlace = layOver(request, place, laid);
        const trackedAdmissions = seen.forest.admissions.size > 0
          ? collectAdmissions(seen.forest, trial, publication)
          : undefined;
        const reads: IFrame["reads"] = { used: false };
        if (trace?.complete && typeof source === "string" && !generation) {
          const selected = site.selection;
          const target = selected && `${selected.target}:${scopedDeclarationKey(selected.id, selected.scope ?? [])}`;
          let editions = trace.editions.get(entry);
          if (!editions) trace.editions.set(entry, editions = new Map());
          reads.edition = (address, version) => {
            const key = target ?? version ?? "";
            editions.set(`${seen.view.length}:${seen.view}${key.length}:${key}${address}`, base.stamp);
          };
        }
        const frame: IFrame = new Frame(
          seen, seen, [], frameInputScope(seen.forest.stamp, []), null, reads, trackedAdmissions,
        );
        const reported = report(frame.forest, site, enter(request, frame, operation), local?.node ?? null, publication);
        const retained = frame.admissions?.findings ?? [];
        // The accepted input digest does not describe a refused replacement.
        if (retained.length)
          for (const trace of store.traces) trace.complete = false;
        result = tell(retained, reported);
      } catch (error) {
        if (request.refusal && error === request.refusal) {
          for (const trace of store.traces) trace.complete = false;
          // Clone the finding fields alone. Cloning the Error would lose them.
          const issue = { ...request.refusal };
          refused = { success: false, value: null, errors: [publication ? publication.clone(issue) : structuredClone(issue)] };
        } else throw error;
      } finally {
        if (!outer) finish(request);
      }
      if (refused) {
        trial?.checkpoint?.("delivering a request answer");
        return refused;
      }
      // An observer or a provider can replace the compiler after admission.
      if (!outer && store.codeVersion) {
        const latest = snapshot(entry);
        if (!latest || (typeof source === "string" &&
            (latest !== current || latest.production !== generation))) return stale();
      }
      trial?.checkpoint?.("delivering a request answer");
      if (result === undefined) throw new Error("Missing request result.");
      return result;
    }

    return Object.assign(run, {
      entry,
      pinned: typeof source !== "string",
      isClosed: (): boolean => closed || (typeof source !== "string" && !pins.has(source)),
      extend(local: IAutoMovieDeclaration): IBinding {
        const next: IAdmission = {
          errors: [...admission.errors],
          told: [...admission.told],
        };
        const root = take(source, bound, local, next, active ? store.activeTrial : requestTrial(store));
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
        // Only a trace opened by the query itself makes the query a subscriber.
        // An external observer must not change the reuse policy of its subjects.
        const subscriber = active?.frame?.edges ? active.frame.reads : undefined;
        if (subscriber) subscriber.observesTrace = true;
        const trial = active ? store.activeTrial : requestTrial(store);
        const collector: ITrace = {
          trial,
          depth: store.recordDepth,
          inputs: new Set(),
          recordDigests: new Set(),
          sources: new Map(),
          editions: new Map(),
          complete:
            live !== undefined &&
            admission.errors.length === 0 &&
            store.providerIdentity.complete,
        };
        if (live && collector.complete) observeSource(collector, source, live);
        const parent: ITrace | undefined = store.traces[store.traces.length - 1];
        store.traces.push(collector);
        let value: Value;
        try {
          trial?.checkpoint?.("starting a dependency trace");
          value = operation(owner!);
        } finally {
          store.traces.pop();
          // The program can change after the last read, including inside a nested trace.
          if (collector.complete) {
            let checked = false;
            try {
              for (const [observed, generation] of collector.sources) {
                if (trial && !trial.debit("dependencies") && trial.checkpoint) {
                  collector.complete = false;
                  break;
                }
                const current = snapshot(typeof observed === "string" ? observed : observed.entry);
                const latest = typeof observed === "string"
                  ? current?.production ?? lifetime
                  : pins.get(observed)?.stamp;
                if (!current || latest !== generation) {
                  collector.complete = false;
                  break;
                }
                if (typeof observed === "string" && collector.editions.has(observed)) {
                  const editions = collector.editions.get(observed)!;
                  if (trial && !trial.debit("dependencies", editions.size) && trial.checkpoint) {
                    collector.complete = false;
                    break;
                  }
                  let enclosing = parent?.editions.get(observed);
                  if (parent?.complete && !enclosing) parent.editions.set(observed, enclosing = new Map());
                  for (const [address, stamp] of editions) {
                    if (stamp !== current.stamp) collector.complete = false;
                    enclosing?.set(address, stamp);
                  }
                }
                if (parent?.complete) {
                  const previous = parent.sources.get(observed);
                  if (previous === undefined) parent.sources.set(observed, generation);
                  else if (previous !== generation) parent.complete = false;
                }
              }
              checked = true;
            } finally {
              if (!checked) {
                if (subscriber) subscriber.incompleteTrace = true;
                if (parent) parent.complete = false;
              }
            }
          }
          if (subscriber && !collector.complete) subscriber.incompleteTrace = true;
          // Nested operations at this depth share their evidence even on a throw.
          // Across query boundaries the completed record carries those same reads.
          // Adding them again only on a cold execution changes the outer digest.
          if (parent !== undefined) {
            if (!collector.complete) parent.complete = false;
            if (parent.depth === collector.depth) {
              if (trial && !trial.debit("dependencies", collector.inputs.size + collector.recordDigests.size) && trial.checkpoint)
                parent.complete = false;
              else {
                for (const token of collector.inputs) parent.inputs.add(token);
                for (const digest of collector.recordDigests) parent.recordDigests.add(digest);
              }
            }
          }
        }
        trial?.checkpoint?.("checking a dependency trace");
        if (!collector.complete) {
          return { value, dependency: { complete: false, digest: null } };
        }
        const slots = collector.recordDigests.size + collector.inputs.size;
        const release = trial?.reserve(8 * slots);
        try {
          trial?.debit("operations", slots);
          trial?.debit("traversed", slots * 8);
          trial?.checkpoint?.("sorting a dependency trace");
          const compare = trial ? (a: string, b: string) => {
            if (!trial.debit("operations")) trial.checkpoint?.("sorting a dependency trace");
            return AutoMovieGeometryText.compareCodeUnits(a, b);
          } : AutoMovieGeometryText.compareCodeUnits;
          const digest = digestContent([
            store.bundle ?? "",
            store.providerIdentity.digest ?? "",
            [...collector.inputs].sort(compare),
            [...collector.recordDigests].sort(compare),
          ], trial);
          return { value, dependency: { complete: true, digest } };
        } finally {
          release?.();
        }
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
    ) {
      const prior = before.reads.edition;
      if (prior === frame.reads.edition) return operation(context);
      before.reads.edition = frame.reads.edition;
      try {
        return operation(context);
      } finally {
        before.reads.edition = prior;
      }
    }
    try {
      request.frame = frame;
      request.context = createContext(request, frame);
      return operation(request.context);
    } finally {
      request.frame = before;
      request.context = context;
    }
  }

  function releaseOverlays(base: IForest, owners: ReadonlyMap<object, number>): void {
    base.overlays.clear();
    overlayOwners.delete(base);
    replaceOwners(store, owners, NO_OWNERS);
  }

  /** An edited snapshot can still have several independent pins. */
  function retireOverlays(base: IForest): void {
    const owners = overlayOwners.get(base);
    if (!owners) return;
    if (snapshots.has(base)) return;
    releaseOverlays(base, owners);
  }

  /** A second pin does not create a second candidate for retention. */
  function* pinnedForests(): Generator<readonly [{ readonly entry: string }, IForest]> {
    for (const [forest, owner] of snapshots) {
      store.activeTrial?.debit("dependencies");
      yield [owner, forest];
    }
  }

  function finish(request: IRequest): void {
    request.names = undefined;
    let trimFailure: { error: unknown } | undefined;
    try {
      if (!closed) trimRequest(request);
    } catch (error) {
      trimFailure = { error };
    }
    // Detach before callbacks. A close or sample failure takes precedence
    // over the first failed release, which in turn precedes a trim failure.
    active = undefined;
    if (store.ordinarySlots) delete store.ordinarySlots;
    if (store.activeEncodedParts) delete store.activeEncodedParts;
    if (store.activeLocalHashes) delete store.activeLocalHashes;
    const trial = store.activeTrial;
    const copies = store.trialCopies;
    delete store.trialCopies;
    if (trial) store.activeTrial = undefined;
    let failure: { error: unknown } | undefined;
    if (copies) for (const release of copies.pending) {
      try { release(); } catch (error) { failure ??= { error }; }
    }
    if (closed) clearStore();
    if (trial) sampleSession(trial, store, memory, true);
    if (failure) throw failure.error;
    if (trimFailure) throw trimFailure.error;
  }

  function trimRequest(request: IRequest): void {
    for (const base of request.bases) {
      if (!base.overlays.size) continue;
      const owners = dropOverlays(base, request.number);
      replaceOwners(store, overlayOwners.get(base) ?? NO_OWNERS, owners);
      overlayOwners.delete(base);
      if (owners.size) overlayOwners.set(base, owners);
    }
    // A cached overlay is only a shortcut for the next inline admission.
    // Give up the oldest ones before evicting an answer or its undo hint.
    if (store.bytes > store.capacity) forgetOwners(store);
    if (store.bytes > store.capacity)
      for (const [base, owners] of overlayOwners) {
        releaseOverlays(base, owners);
        if (store.bytes <= store.capacity) break;
      }
    trim(request, ownerForests(entries, snapshots.size ? pinnedForests() : pins));
  }

  function clearStore(): void {
    overlayOwners.clear();
    delete store.ownerIndex;
    store.records.clear();
    store.beside.clear();
    store.charges.clear();
    delete store.trialShared;
    store.kept.clear();
    store.opaqueKept.clear();
    store.partDigests.clear();
    store.queries.clear();
    store.handles = new WeakSet();
    delete store.ownedViews;
    store.verifiedPlain = new WeakMap();
    store.immutable = new WeakSet();
    delete store.localHashes;
    delete store.activeLocalHashes;
    delete store.usedArchive;
    store.identities = new WeakMap();
    store.nextIdentity = 0;
    store.keptIds = 0;
    store.bytes = 0;
    if (store.trialWorkspace) store.trialWorkspace = 0;
    store.peak = 0;
  }

  function invalidate(): void {
    closed = true;
    for (const trace of store.traces) trace.complete = false;
    lifetime.abort();
    entries.clear();
    pins.clear();
    snapshots.clear();
    inputs = 0;
    pinMemory = undefined;
    if (!active && !writing) clearStore();
  }

  function close(): void {
    idle();
    invalidate();
    if (store.trial) sampleSession(requestTrial(store), store, memory);
  }

  function install<Key, Value, Kind extends string, Fallback>(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
    installation?: string,
    supplied = false,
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
      supplied,
    );
  }

  function scopeRegistry(installation: string, supplied = false): IAutoMovieCompilerRegistry {
    return {
      register: (definition) => install(definition, installation, supplied),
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
  return new Frame(
    { ...seen, owner: place.owner ?? start.owner },
    start, inner, frameInputScope(seen.forest.stamp, inner), frame.edges, frame.reads,
  );
}

/** Length-prefixed forest stamp and ordered overlay provenance key. */
function frameInputScope(stamp: number, inner: readonly IRoot[]): string {
  const raw: string = inner.length === 0
    ? String(stamp)
    : `${stamp}|${inner.map((r) => `${r.key.length}:${r.key}=${r.content}`).join(",")}`;
  return `${raw.length}:${raw}`;
}
