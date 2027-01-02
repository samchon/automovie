import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IFrame } from "./IFrame";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { IRecordEdge } from "./IRecordEdge";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { besideOf } from "./besideOf";
import { canBorrow } from "./canBorrow";
import { chargeRecord } from "./chargeRecord";
import { collectAdmissions } from "./collectAdmissions";
import { copyAnswer } from "./copyAnswer";
import { createRecord } from "./createRecord";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { findRecord } from "./findRecord";
import { forgetOwners } from "./forgetOwners";
import { moveBeside } from "./moveBeside";
import { noteAsked } from "./noteAsked";
import { placeOf } from "./placeOf";
import { readInput } from "./readInput";
import { refreshInputCharge } from "./refreshInputCharge";
import { releasePlanned } from "./releasePlanned";
import { runRecord } from "./runRecord";
import { testRecord } from "./testRecord";
import { workOf } from "./workOf";

/** Make a computation callable. Only this function can call it, so its types stay true. */
export function register<Key, Value, Kind extends string, Fallback>(
  store: IStore,
  active: () => IRequest | undefined,
  definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
  installation?: string,
  supplied = false,
): (
  context: IAutoMovieCompilerQueryContext,
  key: IAutoMovieCompilerContentKey<Key>,
) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> {
  const query: IQuery = enter(store, definition, supplied, installation);
  return (context, key) => {
    const request: IRequest | undefined = active();
    if (
      !request?.frame ||
      request.context !== context ||
      store.queries.get(query.name) !== query
    ) {
      for (const trace of store.traces) trace.complete = false;
      throw new Error("Foreign or expired compiler context");
    }
    const frame: IFrame = request.frame;
    store.activeTrial?.debit("dependencies");
    let result: ReturnType<typeof find>;
    try {
      const local: boolean =
        query.settled &&
        store.shared === undefined &&
        store.archive === undefined &&
        !store.usedArchive &&
        store.activeTrial === undefined &&
        request.plan?.queries.get(query.name)?.byInput === undefined;
      const asked: IAsked = readInput(store, query, key, request.projected, local);
      result = find(request, frame, query, asked);
      noteAsked(request, result.record);
    } catch (error) {
      // A caller can recover from a key, observer or storage exception
      // before an execution frame exists to carry its dependencies.
      if (frame.edges) frame.reads.caught = true;
      for (const trace of store.traces) trace.complete = false;
      throw error;
    }
    const { record, answer, borrowed } = result;
    if (record.retry && frame.edges) frame.reads.caught = true;
    const activeTrace = store.traces[store.traces.length - 1];
    const traced = activeTrace?.complete && activeTrace.depth === store.recordDepth;
    if (record.edges.length && (!frame.edges || traced)) {
      // A trace inside an operation can finish before that operation publishes
      // its findings. Associate any refusal with this read, including warm hits.
      if (record.inlineAdmissions || (traced && frame.forest.admissions.size))
        frame.admissions ??= collectAdmissions(frame.forest, store.activeTrial, request.publication);
      if (frame.admissions?.record(record) && activeTrace && traced) activeTrace.complete = false;
    }
    if (activeTrace && traced && activeTrace.complete) {
      // The request can evict this record or replace its edges before the trace ends.
      try {
        frame.reads.edition?.(`q|${query.name}`, record.version);
        const observed = dependencyOfRecord(store, record);
        if (observed.complete && observed.digest !== null) activeTrace.recordDigests.add(observed.digest);
        else activeTrace.complete = false;
      } catch (error) {
        if (frame.edges) frame.reads.caught = true;
        for (const trace of store.traces) trace.complete = false;
        throw error;
      }
    }
    if (frame.edges)
      if (record.edges.length) {
        note(frame, record, borrowed);
        if (request.plan !== undefined) {
          frame.reads.pending ??= new Set();
          if (!frame.reads.pending.has(record)) {
            ++record.readers;
            frame.reads.pending.add(record);
          }
        }
      } else {
        frame.reads.lent ??= new Set();
        frame.reads.lent.add(record);
      }
    if (request.plan !== undefined)
      return releasePlanned(request, frame, record, answer) as
        IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
    return (frame.edges || query.opaque
      ? answer
      : copyAnswer(store, answer, record.spine)) as
      IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
  };
}

function enter<Key, Value, Kind extends string, Fallback>(
  store: IStore,
  definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
  supplied: boolean,
  installation?: string,
): IQuery {
  const { name } = definition;
  const previous: IQuery | undefined = store.queries.get(name);
  if (previous && (previous.definition !== definition || previous.installation !== installation))
    throw new Error("Duplicate compiler query: " + name);
  if (previous) return previous;
  const { key, identity, equals } = definition;
  const query: IQuery = {
    name,
    definition,
    opaque: definition.opaque ?? false,
    borrowable: definition.borrowable ?? false,
    frozen: definition.frozen ?? false,
    // Only an owned construction path can certify the whole reachable
    // value. A generator's version identifies its code, not its buffers,
    // accessors or aliases. Snapshot its plain values at admission.
    settled: !supplied && (definition.settled ?? false),
    shareable: definition.shareable ?? false,
    ...(installation !== undefined && { installation }),
    ...(key && { key: key as IQuery["key"] }),
    ...(identity && { identity: identity as IQuery["identity"] }),
    ...(equals && { equals: equals as IQuery["equals"] }),
    execute: definition.execute as IQuery["execute"],
  };
  store.queries.set(query.name, query);
  return query;
}

/** Give the record of an input with an answer that is right in the frame. */
function find(request: IRequest, frame: IFrame, query: IQuery, asked: IAsked): {
  readonly record: IRecord;
  readonly answer: IAnswer;
  readonly borrowed?: true;
} {
  const { store }: IRequest = request;
  const unit = query.identity ? placeOf(query, frame.view, asked) : undefined;
  if (unit !== undefined) request.units.add(unit);
  const present: IRecord | undefined = findRecord(store, query, frame, asked, unit);
  const known: IRecord | undefined = present?.version === asked.version
    ? present
    : (findBeside(request, unit, asked) ?? present);
  // Inline declarations and pins can leave every dependency of the entry's answer intact.
  // Check without changing its verification stamp or running any child under another view.
  if (!known && (!query.opaque || query.borrowable)) {
    const view = `${frame.entry.length}:${frame.entry}:`;
    const base = frame.view === view ? undefined : store.records.get(placeOf(query, view, asked));
    if (base?.answer && base.version === asked.version &&
        canBorrow(request, base, frame)) {
      base.used = request.number;
      refreshInputCharge(store, base);
      return { record: base, answer: reuse(store, base, base.answer, frame), borrowed: true };
    }
  }
  if (!known || isLeft(request, unit, known, asked)) {
    // Undo can reuse an older version without moving it to the unit's main
    // address. Only choose the starting hint here, never the version to read.
    const before = previousAnswer(store, unit, known);
    const { record, input } = begin(query, frame, asked);
    record.address = unit ?? placeOf(query, frame.view, asked);
    store.records.set(record.address, record);
    const answer: IAnswer = runRecord(request, record, frame, input, before);
    const baseView: string = `${frame.entry.length}:${frame.entry}:`;
    const promoted: boolean =
      frame.view !== baseView &&
      record.address !== null &&
      record.address.startsWith(`${query.name.length}:${query.name}|${baseView.length}:${baseView}|`);
    return promoted ? { record, answer, borrowed: true } : { record, answer };
  }
  if (known.busy) return findAside(request, frame, query, asked, unit);
  if (known.retry && known.used !== request.number)
    return { record: known, answer: runRecord(request, known, frame, asked) };
  if (known.version !== asked.version) return known.used === request.number
    ? findAside(request, frame, query, asked, unit, known)
    : {
        record: known,
        answer: runRecord(request, known, frame, asked, previousAnswer(store, unit, known)),
      };
  const state: ReturnType<typeof testRecord> = testRecord(
    request,
    known,
    frame,
  );
  if (state === "taken") return findAside(request, frame, query, asked, unit);
  if (state === "ran" || !known.answer)
    return { record: known, answer: known.answer ?? runRecord(request, known, frame, asked) };
  return { record: known, answer: reuse(store, known, known.answer, frame) };
}

/** Select a hint independently of the address used for exact version lookup. */
function previousAnswer(
  store: IStore,
  unit: string | undefined,
  present?: IRecord,
): Pick<IAnswer, "value"> | null {
  let prior: IRecord | undefined = present?.answer && !present.busy && !present.released
    ? present : undefined;
  const versions = unit === undefined ? undefined : store.beside.get(unit);
  if (versions)
    for (const other of versions) {
      if (other.busy || other.released || !other.answer) continue;
      const difference = prior ? preference(other) - preference(prior) : 1;
      if (!prior || difference > 0 || (difference === 0 && other.used > prior.used)) prior = other;
      // Many narrowed poses use the same unit in one request. A settled
      // value from the newest request wins every remaining tie. A nested
      // request can be newer than the frame doing this lookup.
      if (prior.used === store.requests && prior.query.settled && preference(prior) === 2) break;
    }
  return prior?.hint ?? prior?.answer ?? null;
}

/** A failed read can be newer than the last usable answer. Partial values still count. */
function preference(record: IRecord): number {
  const value = record.answer?.value;
  return value !== null && value !== undefined ? 2 : record.hint ? 1 : 0;
}

/**
 * Whether the version that an earlier request has asked for leaves the address of its unit to the one that is
 * asked now. It is held beside it, so an edit that is taken back finds it again. `keepBeside` gives up what was
 * asked for before it, so a unit that is asked for ever other inputs holds two of them.
 */
function isLeft(
  { store, number }: IRequest,
  unit: string | undefined,
  known: IRecord,
  asked: IAsked,
): boolean {
  if (known.version === asked.version || known.busy || known.used >= number || unit === undefined)
    return false;
  if (moveBeside(store, unit, known)) return true;
  // A dropped answer can still have a live key and readers. Reusing its
  // address must not change what those readers can verify or archive.
  if (known.readers && known.address === unit) {
    forgetOwners(store);
    store.records.delete(unit);
    known.address = null;
    chargeRecord(store, known);
    return true;
  }
  return false;
}

/** A further version of a unit that an earlier request has asked for. */
function findBeside(
  { store }: IRequest,
  unit: string | undefined,
  asked: IAsked,
): IRecord | undefined {
  if (unit === undefined || store.beside.size === 0) return undefined;
  return store.records.get(besideOf(unit, asked.version));
}

/**
 * Serve a call whose place this request uses for another input or for other
 * declarations. The record has no address in the request, and `keepBeside` gives it one
 * beside its unit. Where another one stands there, it lives as long as an edge names it.
 *
 * @param present The version that holds the place.
 */
function findAside(
  request: IRequest,
  frame: IFrame,
  query: IQuery,
  asked: IAsked,
  unit: string = placeOf(query, frame.view, asked),
  present?: IRecord,
): ReturnType<typeof find> {
  const place: string = `${unit.length}:${unit}|${frame.forest.stamp}|${asked.version}`;
  const known: IRecord | undefined = request.aside.get(place)?.record;
  if (known?.answer) {
    refreshInputCharge(request.store, known);
    return {
      record: known,
      answer: reuse(request.store, known, known.answer, frame),
    };
  }
  const { record, input } = begin(query, frame, asked);
  const answer: IAnswer = runRecord(
    request,
    record,
    frame,
    input,
    previousAnswer(request.store, query.identity ? unit : undefined, present),
  );
  request.aside.set(place, { unit, record });
  return { record, answer };
}

/** Make a record and own its input once, carrying its measured bytes and owners. */
function begin(
  query: IQuery,
  frame: IFrame,
  asked: IAsked,
): { readonly record: IRecord; readonly input: IAsked } {
  const owned = asked.own();
  return {
    record: createRecord(query, frame.entry, asked.version, owned.key),
    input: { ...asked, own: () => owned },
  };
}

function reuse(
  store: IStore,
  record: IRecord,
  answer: IAnswer,
  frame: IFrame,
): IAnswer {
  store.observe?.(workOf(record, "reuse", frame.forest.revision, frame.entry));
  return answer;
}

/** Write an answer down as read, unless the same reading stands there. */
function note(frame: IFrame, record: IRecord, borrowed?: true): void {
  frame.reads.called ??= new Map();
  const prior: IRecordEdge | Set<string> | undefined = frame.reads.called.get(record);
  if (prior && !(prior instanceof Set) && prior.version === record.version &&
      prior.serial === record.serial && prior.borrowed === borrowed &&
      prior.inner === frame.inner) return;
  const edge: IRecordEdge = {
    type: "record",
    record,
    version: record.version,
    serial: record.serial,
    ...(borrowed && { borrowed }),
    inner: frame.inner,
  };
  if (!prior) frame.reads.called.set(record, edge);
  else {
    // Keep first-read order in the edge list. Only a repeated call with
    // another scope or version needs an index over its alternatives.
    const keys: Set<string> = prior instanceof Set ? prior : new Set([edgeKey(prior)]);
    const size: number = keys.size;
    if (keys.add(edgeKey(edge)).size === size) return;
    if (keys !== prior) frame.reads.called.set(record, keys);
  }
  frame.edges!.push(edge);
}

function edgeKey(edge: IRecordEdge): string {
  return JSON.stringify([
    edge.version, edge.serial, !!edge.borrowed,
    edge.inner.map((root) => [root.key, root.content]),
  ]);
}
