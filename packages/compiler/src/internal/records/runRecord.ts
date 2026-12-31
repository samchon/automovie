import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

import { Frame } from "./Frame";
import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IEdge } from "./IEdge";
import type { IFrame } from "./IFrame";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { NO_OWNERS } from "./NO_OWNERS";
import { SHARED_STORE } from "./SHARED_STORE";
import { createContext } from "./createContext";
import { keepAnswer } from "./keepAnswer";
import { observeWork } from "./observeWork";
import { refuseRing } from "./refuseRing";
import { replaceOwners } from "./replaceOwners";
import { restoreAnswer } from "./restoreAnswer";
import { workOf } from "./workOf";

/**
 * Run the computation of a record and keep what it answers and what it read. The answer
 * of an earlier process or a caller-owned shared store takes the place of the run where
 * it is right.
 *
 * A run that throws leaves a record as it was, and gives up one that never held an
 * answer.
 *
 * @param before A value from the same unit, including across an in-place failed revalidation.
 * @reference [Salsa](https://github.com/salsa-rs/salsa): recording active query dependency reads in execution order.
 */
export function runRecord(
  request: IRequest,
  record: IRecord,
  place: IPlace,
  asked?: IAsked,
  before: Pick<IAnswer, "value"> | null = record.hint ?? record.answer,
): IAnswer {
  const { store }: IRequest = request;
  const version: string = asked?.version ?? record.version;
  const running: string = `${record.query.name.length}:${record.query.name}|${place.forest.stamp}|${version}`;
  const names: readonly string[] | undefined = namesFrom(request, running);
  if (names) return refuseRing(request, names);
  const discardIfEmpty = (): void => {
    if (record.serial === 0 && record.address !== null) {
      store.records.delete(record.address);
      record.address = null;
    }
  };
  let saved: ReturnType<typeof restoreAnswer>;
  try {
    saved = restoreAnswer(request, record.query, version, place);
    if (saved) {
      store.observe?.(
        workOf(record, "reuse", place.forest.revision, place.entry),
      );
      store.activeTrial?.checkpoint?.(record.query.name);
      const owned = asked?.own();
      store.activeTrial?.checkpoint?.(record.query.name);
      return keepAnswer(request, record, place, {
        ...saved,
        before,
        fromArchive: true,
        // Flattened declaration reads alone cannot reconstruct a query trace.
        ...(saved.restoredDependency === undefined && { loanTrace: null }),
        ...(owned && { input: { version, ...owned } }),
      });
    }
  } catch (error) {
    discardIfEmpty();
    throw error;
  }
  if (
    store.shared !== undefined &&
    (!record.query.opaque || record.query.shareable)
  ) {
    const codeVersion: string = store.bundle ?? "";
    const installation: string = record.query.installation ?? store.installation;
    store.activeTrial?.debit("dependencies");
    const shared = store.shared[SHARED_STORE].read(
      record.query.name,
      codeVersion,
      version,
      installation,
    );
    if (shared !== undefined) {
      try {
        store.observe?.(
          workOf(record, "reuse", place.forest.revision, place.entry),
        );
        store.activeTrial?.checkpoint?.(record.query.name);
        const owned = asked?.own();
        store.activeTrial?.checkpoint?.(record.query.name);
        return keepAnswer(request, record, place, {
          ...shared,
          before,
          edges: [],
          fromShared: true,
          ...(owned && { input: { version, ...owned } }),
        });
      } catch (error) {
        discardIfEmpty();
        throw error;
      }
    }
  }
  const frame: IFrame | undefined = request.frame;
  if (saved === null && store.activeTrial) {
    store.activeTrial.debit("attempts");
    store.activeTrial.dispatch("fallbacks");
  }
  const context: IAutoMovieCompilerQueryContext | undefined = request.context;
  const reads: IFrame["reads"] = { used: false };
  let held: ReadonlyMap<object, number> | undefined;
  record.busy = true;
  request.running.set(running, record.query.name);
  const depth: number = request.plainDepth ?? 0;
  if (store.archive && !record.query.opaque) request.plainDepth = depth + 1;
  ++store.recordDepth;
  try {
    store.activeTrial?.checkpoint?.(record.query.name);
    const owned = asked?.own();
    // Planned releases inside execute can retire the last record owning
    // a part of this input before the new record takes over its links.
    if (request.plan && owned?.owners.size) {
      held = new Map(owned.owners);
      replaceOwners(store, NO_OWNERS, held);
    }
    const key: IRecord["key"] = owned?.key ?? record.key;
    const liveKey: IRecord["key"] = asked?.live ?? key;
    const edges: IEdge[] = [];
    store.activeTrial?.debit("operations");
    const answer: IAnswer = observeWork(
      store,
      store.observe && workOf(record, "execute", place.forest.revision, place.entry),
      () => {
        const { entry, view, base, forest, chain, owner, entryOwner }: IPlace = place;
        const start: IPlace = { entry, view, base, forest, chain, owner, entryOwner };
        const stampText: string = String(forest.stamp);
        const own: IFrame = new Frame(
          start, start, [], `${stampText.length}:${stampText}`, edges, reads,
        );
        request.frame = own;
        request.context = createContext(request, own);
        store.activeTrial?.checkpoint?.(record.query.name);
        return record.query.execute(request.context, liveKey, before?.value);
      },
    );
    if (record.query.key !== undefined && edges.length > 0)
      throw new Error(
        `Compiler query "${record.query.name}" uses a projected key and must read no declarations`,
      );
    store.activeTrial?.checkpoint?.(record.query.name);
    return keepAnswer(request, record, place, {
      answer,
      before,
      edges,
      ...(reads.lent && { lent: reads.lent }),
      usedRequest: reads.used || reads.caught === true || reads.observesTrace === true,
      ...(reads.observesTrace && { observesTrace: true }),
      ...(reads.caught && { retry: true }),
      ...((reads.caught || reads.incompleteTrace) && { loanTrace: null }),
      ...(owned && { input: { version, ...owned } }),
    });
  } catch (error) {
    // A caller may catch this error, but there is no completed record to
    // contribute the reads that happened inside the failed computation.
    for (const trace of store.traces) trace.complete = false;
    const failed = request.frame;
    if (frame?.edges && failed && failed !== frame && failed.edges) {
      // A recovery in the caller is valid only while the reads that led
      // to the exception still hold, including any overlay at the call.
      frame.reads.caught = true;
      for (const edge of failed.edges)
        frame.edges.push(frame.inner.length
          ? { ...edge, inner: [...frame.inner, ...edge.inner] }
          : edge);
      if (failed.reads.lent) {
        frame.reads.lent ??= new Set();
        for (const child of failed.reads.lent) frame.reads.lent.add(child);
      }
      if (reads.pending) {
        frame.reads.pending ??= new Set();
        for (const child of reads.pending) {
          if (frame.reads.pending.has(child)) --child.readers;
          else frame.reads.pending.add(child);
        }
        delete reads.pending;
      }
    }
    discardIfEmpty();
    throw error;
  } finally {
    if (reads.pending)
      for (const child of reads.pending)
        if (--child.readers === 0) request.loose.add(child);
    if (held) replaceOwners(store, held, NO_OWNERS);
    --store.recordDepth;
    request.frame = frame;
    request.context = context;
    request.running.delete(running);
    if (request.plainDepth !== undefined) request.plainDepth = depth;
    record.busy = false;
  }
}

/** The names from a running computation on, or nothing when it does not run. */
function namesFrom(
  request: IRequest,
  running: string,
): readonly string[] | undefined {
  if (!request.running.has(running)) return undefined;
  const names: string[] = [];
  const trial = request.store.activeTrial;
  for (const [address, name] of request.running) {
    trial?.debit("dependencies");
    if (names.length || address === running) names.push(name);
  }
  return names;
}
