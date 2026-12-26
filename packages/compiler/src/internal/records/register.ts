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
import { createRecord } from "./createRecord";
import { findRecord } from "./findRecord";
import { lendAnswer } from "./lendAnswer";
import { moveBeside } from "./moveBeside";
import { noteAsked } from "./noteAsked";
import { placeOf } from "./placeOf";
import { readInput } from "./readInput";
import { refreshInputCharge } from "./refreshInputCharge";
import { runRecord } from "./runRecord";
import { testRecord } from "./testRecord";
import { workOf } from "./workOf";

/** Make a computation callable. Only this function can call it, so its types stay true. */
export function register<Key, Value, Kind extends string, Fallback>(
  store: IStore,
  active: () => IRequest | undefined,
  definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
): (
  context: IAutoMovieCompilerQueryContext,
  key: IAutoMovieCompilerContentKey<Key>,
) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> {
  const query: IQuery = enter(store, definition);
  return (context, key) => {
    const request: IRequest | undefined = active();
    if (
      !request?.frame ||
      request.context !== context ||
      store.queries.get(query.name) !== query
    )
      throw new Error("Foreign or expired compiler context");
    const frame: IFrame = request.frame;
    const asked: IAsked = readInput(store, query, key);
    const { record, answer } = find(request, frame, query, asked);
    noteAsked(request, record);
    if (frame.edges)
      if (record.edges.length) note(frame, record);
      else frame.lent.add(record);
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
): IQuery {
  const previous: IQuery | undefined = store.queries.get(definition.name);
  if (previous && previous.definition !== definition)
    throw new Error("Duplicate compiler query: " + definition.name);
  if (previous) return previous;
  const query: IQuery = {
    name: definition.name,
    definition,
    opaque: definition.opaque ?? false,
    frozen: definition.frozen ?? false,
    shareable: definition.shareable ?? false,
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
} {
  const { store }: IRequest = request;
  if (query.identity) request.units.add(placeOf(query, frame.view, asked));
  const known: IRecord | undefined = findRecord(store, query, frame, asked);
  if (known?.version !== asked.version) {
    const other: IRecord | undefined = findBeside(request, frame, query, asked);
    if (other?.answer) {
      refreshInputCharge(store, other);
      return { record: other, answer: reuse(store, other, other.answer, frame) };
    }
  }
  if (!known || isLeft(request, frame, known, asked)) {
    const { record, input } = begin(query, frame, asked);
    record.address = placeOf(query, frame.view, asked);
    store.records.set(record.address, record);
    return { record, answer: runRecord(request, record, frame, input) };
  }
  if (known.busy) return findAside(request, frame, query, asked);
  if (known.version !== asked.version) return known.used === request.number
    ? findAside(request, frame, query, asked)
    : { record: known, answer: runRecord(request, known, frame, asked) };
  const state: ReturnType<typeof testRecord> = testRecord(
    request,
    known,
    frame,
  );
  if (state === "taken") return findAside(request, frame, query, asked);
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
  frame: IFrame,
  known: IRecord,
  asked: IAsked,
): boolean {
  return known.version !== asked.version && !known.busy &&
    known.used < number &&
    moveBeside(store, placeOf(known.query, frame.view, asked), known);
}

/** A further version of a unit that an earlier request has asked for. It read nothing, so it is right here. */
function findBeside(
  request: IRequest,
  frame: IFrame,
  query: IQuery,
  asked: IAsked,
): IRecord | undefined {
  const { store }: IRequest = request;
  if (!query.identity || store.beside.size === 0) return undefined;
  const other: IRecord | undefined = store.records.get(
    besideOf(placeOf(query, frame.view, asked), asked.version),
  );
  if (other) other.used = request.number;
  return other;
}

/**
 * Serve a call whose place this request uses for another input or for other
 * declarations. The record has no address and lives as long as an edge names it. So
 * a computation that reads both versions finds both again after an edit elsewhere.
 * One that read nothing has no edge, and `keepBeside` gives it an address.
 */
function findAside(
  request: IRequest,
  frame: IFrame,
  query: IQuery,
  asked: IAsked,
): ReturnType<typeof find> {
  const unit: string = placeOf(query, frame.view, asked);
  const place: string = `${unit.length}:${unit}|${frame.forest.stamp}|${asked.version}`;
  const known: IRecord | undefined = request.aside.get(place)?.record;
  if (known?.answer) {
    refreshInputCharge(request.store, known);
    return { record: known, answer: reuse(request.store, known, known.answer, frame) };
  }
  const { record, input } = begin(query, frame, asked);
  const answer: IAnswer = runRecord(request, record, frame, input);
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
function note(frame: IFrame, record: IRecord): void {
  let edges: IRecordEdge[] | undefined = frame.called.get(record);
  if (!edges) {
    edges = [];
    frame.called.set(record, edges);
  }
  if (edges.some((edge) => edge.version === record.version && edge.serial === record.serial && edge.inner === frame.inner)) return;
  const edge: IRecordEdge = {
    type: "record",
    record,
    version: record.version,
    serial: record.serial,
    inner: frame.inner,
  };
  edges.push(edge);
  frame.edges!.push(edge);
}
