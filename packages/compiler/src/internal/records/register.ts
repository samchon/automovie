import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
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
import { createRecord } from "./createRecord";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { findRecord } from "./findRecord";
import { lendAnswer } from "./lendAnswer";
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
): (
  context: IAutoMovieCompilerQueryContext,
  key: IAutoMovieCompilerContentKey<Key>,
) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> {
  const query: IQuery = enter(store, definition, installation);
  return (context, key) => {
    const request: IRequest | undefined = active();
    if (
      !request?.frame ||
      request.context !== context ||
      store.queries.get(query.name) !== query
    )
      throw new Error("Foreign or expired compiler context");
    const frame: IFrame = request.frame;
    const asked: IAsked = readInput(store, query, key, request.projected);
    const { record, answer, borrowed } = find(request, frame, query, asked);
    noteAsked(request, record);
    const activeTrace = store.traces[store.traces.length - 1];
    if (activeTrace?.complete && activeTrace.depth === store.recordDepth) {
      // The request can evict this record or replace its edges before the trace ends.
      const observed = dependencyOfRecord(store, record);
      if (observed.complete && observed.digest !== null) activeTrace.recordDigests.add(observed.digest);
      else activeTrace.complete = false;
    }
    if (frame.admissions !== undefined && record.edges.length > 0)
      frame.admissions.records.add(record);
    if (frame.edges)
      if (record.edges.length) {
        note(frame, record, borrowed);
        if (request.plan !== undefined) {
          request.inFlightEdges ??= new Set();
          request.inFlightEdges.add(record);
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
      : record.spine
        ? lendAnswer(answer, record.spine)
        : Plain.copyPlainContent(answer)) as
      IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
  };
}

function enter<Key, Value, Kind extends string, Fallback>(
  store: IStore,
  definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
  installation?: string,
): IQuery {
  const previous: IQuery | undefined = store.queries.get(definition.name);
  if (previous && previous.definition !== definition)
    throw new Error("Duplicate compiler query: " + definition.name);
  if (previous) return previous;
  const query: IQuery = {
    name: definition.name,
    definition,
    opaque: definition.opaque ?? false,
    borrowable: definition.borrowable ?? false,
    frozen: definition.frozen ?? false,
    settled: definition.settled ?? false,
    shareable: definition.shareable ?? false,
    ...(installation !== undefined && { installation }),
    ...(definition.key && { key: definition.key as IQuery["key"] }),
    ...(definition.identity && { identity: definition.identity as IQuery["identity"] }),
    ...(definition.equals && { equals: definition.equals as IQuery["equals"] }),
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
    let prior = known;
    if (unit !== undefined && store.beside.size) {
      const versions = store.beside.get(unit);
      if (versions)
        for (const other of versions)
          if (!other.busy && !other.released && other.answer && (!prior || other.used > prior.used))
            prior = other;
    }
    const { record, input } = begin(query, frame, asked);
    record.address = unit ?? placeOf(query, frame.view, asked);
    store.records.set(record.address, record);
    return {
      record,
      answer: runRecord(request, record, frame, input, prior?.answer),
    };
  }
  if (known.busy) return findAside(request, frame, query, asked, unit);
  if (known.version !== asked.version) return known.used === request.number
    ? findAside(request, frame, query, asked, unit, known)
    : { record: known, answer: runRecord(request, known, frame, asked) };
  const state: ReturnType<typeof testRecord> = testRecord(
    request,
    known,
    frame,
  );
  if (state === "taken") return findAside(request, frame, query, asked, unit);
  if (state === "ran" || !known.answer)
    return { record: known, answer: known.answer ?? runRecord(request, known, frame) };
  return { record: known, answer: reuse(store, known, known.answer, frame) };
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
  return known.version !== asked.version && !known.busy &&
    known.used < number &&
    unit !== undefined && moveBeside(store, unit, known);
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
    present?.answer,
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
  let edges: IRecordEdge[] | undefined = frame.reads.called.get(record);
  if (!edges) {
    edges = [];
    frame.reads.called.set(record, edges);
  }
  if (
    edges.some((edge) => edge.version === record.version && edge.serial === record.serial &&
      edge.borrowed === borrowed && (edge.inner === frame.inner ||
        (edge.inner.length === frame.inner.length &&
          edge.inner.every((root, i) => root === frame.inner[i] || root.content === frame.inner[i]!.content))))
  )
    return;
  const edge: IRecordEdge = {
    type: "record",
    record,
    version: record.version,
    serial: record.serial,
    ...(borrowed && { borrowed }),
    inner: frame.inner,
  };
  edges.push(edge);
  frame.edges!.push(edge);
}
