import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IDefinition } from "./IDefinition";
import type { IFrame } from "./IFrame";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { IRecordEdge } from "./IRecordEdge";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { besideOf } from "./besideOf";
import { captureAnswer } from "./captureAnswer";
import { createRecord } from "./createRecord";
import { findRecord } from "./findRecord";
import { placeOf } from "./placeOf";
import { readInput } from "./readInput";
import { restoreAnswer } from "./restoreAnswer";
import { runRecord } from "./runRecord";
import { testRecord } from "./testRecord";
import { workOf } from "./workOf";

/** Make a computation callable. Only this function can call it, so its types stay true. */
export function register<Key, Value, Kind extends string, Mode extends "content" | "occurrence", Fallback>(
  store: IStore,
  active: () => IRequest | undefined,
  definition: IDefinition<Key, Value, Kind, Mode, Fallback>,
): (
  context: IAutoMovieCompilerQueryContext,
  key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
  seconds?: IAutoMovieMotionInterval,
) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback> {
  const query: IQuery = enter(store, definition);
  return (context, key, seconds) => {
    const request: IRequest | undefined = active();
    if (!request?.frame || request.context !== context || store.queries.get(query.name) !== query)
      throw new Error("Foreign or expired compiler context");
    if (key.type !== query.keying || (key.type === "occurrence") !== !!key.occurrence)
      throw new Error("Wrong query key mode");
    if (seconds && !query.within) throw new Error("No part of this answer can be read: " + query.name);
    const frame: IFrame = request.frame;
    const asked: IAsked = readInput(store, query, key);
    const { record, answer } = find(request, frame, query, asked);
    captureAnswer(request, frame, asked, { record, answer });
    if (frame.edges && record.edges.length) note(frame, record, seconds ?? null);
    const seen: IAnswer = seconds && answer.value !== null
      ? { ...answer, value: query.within!(answer.value, seconds) } : answer;
    return (frame.edges || query.opaque ? seen : structuredClone(seen)) as
      IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
  };
}

function enter<Key, Value, Kind extends string, Mode extends "content" | "occurrence", Fallback>(
  store: IStore,
  definition: IDefinition<Key, Value, Kind, Mode, Fallback>,
): IQuery {
  const previous: IQuery | undefined = store.queries.get(definition.name);
  if (previous && previous.definition !== definition) throw new Error("Duplicate compiler query: " + definition.name);
  if (previous) return previous;
  if (definition.within && !definition.differs)
    throw new Error("A part can be read only when changes are told: " + definition.name);
  const query: IQuery = {
    name: definition.name, keying: definition.keying, definition, opaque: definition.opaque ?? false,
    ...(definition.identity && { identity: definition.identity as IQuery["identity"] }),
    ...(definition.differs && { differs: definition.differs as IQuery["differs"] }),
    ...(definition.within && { within: definition.within as IQuery["within"] }),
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
    if (other?.answer) return { record: other, answer: reuse(store, other, other.answer, frame) };
  }
  if (!known) {
    const { record, input } = begin(query, frame, asked);
    record.address = placeOf(query, frame.view, asked);
    store.records.set(record.address, record);
    return { record, answer: make(request, record, frame, input) };
  }
  if (known.busy) return findAside(request, frame, query, asked);
  if (known.version !== asked.version) return known.used === request.number
    ? findAside(request, frame, query, asked)
    : { record: known, answer: make(request, known, frame, asked) };
  const state: ReturnType<typeof testRecord> = testRecord(request, known, frame);
  if (state === "taken") return findAside(request, frame, query, asked);
  if (state === "ran" || !known.answer)
    return { record: known, answer: known.answer ?? runRecord(request, known, frame) };
  return { record: known, answer: reuse(store, known, known.answer, frame) };
}

/** A further version of a unit that an earlier request has asked for. It read nothing, so it is right here. */
function findBeside(request: IRequest, frame: IFrame, query: IQuery, asked: IAsked): IRecord | undefined {
  const { store }: IRequest = request;
  if (!query.identity || store.beside.size === 0) return undefined;
  const other: IRecord | undefined = store.records.get(besideOf(placeOf(query, frame.view, asked), asked.version));
  if (other) other.used = request.number;
  return other;
}

/**
 * Serve a call whose place this request uses for another input or for other
 * declarations. The record has no address and lives as long as an edge names it. So
 * a computation that reads both versions finds both again after an edit elsewhere.
 * One that read nothing has no edge, and `keepBeside` gives it an address.
 */
function findAside(request: IRequest, frame: IFrame, query: IQuery, asked: IAsked): ReturnType<typeof find> {
  const unit: string = placeOf(query, frame.view, asked);
  const place: string = `${unit}|${frame.forest.stamp}|${asked.version}`;
  const known: IRecord | undefined = request.aside.get(place)?.record;
  if (known?.answer) return { record: known, answer: reuse(request.store, known, known.answer, frame) };
  const { record, input } = begin(query, frame, asked);
  const answer: IAnswer = make(request, record, frame, input);
  request.aside.set(place, { unit, record });
  return { record, answer };
}

/** Take the answer that an earlier process saved for a new version, or compute it. */
function make(request: IRequest, record: IRecord, frame: IFrame, asked: IAsked): IAnswer {
  return restoreAnswer(request, record, frame, asked) ?? runRecord(request, record, frame, asked);
}

/** Make a record and own its input once. `runRecord` measures what stands in it. */
function begin(query: IQuery, frame: IFrame, asked: IAsked): { readonly record: IRecord; readonly input: IAsked } {
  const key: IRecord["key"] = asked.own();
  return { record: createRecord(query, frame.entry, asked.version, key), input: { ...asked, own: () => key } };
}

function reuse(store: IStore, record: IRecord, answer: IAnswer, frame: IFrame): IAnswer {
  record.visited = true;
  store.observe?.(workOf(record, "reuse", frame.forest.revision));
  return answer;
}

/** Write an answer down as read, unless the same reading stands there. */
function note(frame: IFrame, record: IRecord, seconds: IAutoMovieMotionInterval | null): void {
  let edges: IRecordEdge[] | undefined = frame.called.get(record);
  if (!edges) {
    edges = [];
    frame.called.set(record, edges);
  }
  if (edges.some((edge) => edge.version === record.version && edge.serial === record.serial && edge.inner === frame.inner
      && edge.seconds?.start === seconds?.start && edge.seconds?.end === seconds?.end)) return;
  const edge: IRecordEdge = {
    type: "record", record, version: record.version, serial: record.serial, inner: frame.inner, seconds,
  };
  edges.push(edge);
  frame.edges!.push(edge);
}
