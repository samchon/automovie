import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IEdge } from "./IEdge";
import type { IFrame } from "./IFrame";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { SHARED_STORE } from "./SHARED_STORE";
import { createContext } from "./createContext";
import { keepAnswer } from "./keepAnswer";
import { observeWork } from "./observeWork";
import { refuseRing } from "./refuseRing";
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
 * @param before The answer of another version of the same unit. Absent, the one that the record holds.
 * @reference [Salsa](https://github.com/salsa-rs/salsa): recording active query dependency reads in execution order.
 */
export function runRecord(
  request: IRequest,
  record: IRecord,
  place: IPlace,
  asked?: IAsked,
  before: IAnswer | null = record.answer,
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
      const owned = asked?.own();
      return keepAnswer(request, record, place, {
        ...saved,
        // The archive records flattened declaration reads only.
        loanTrace: null,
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
    const codeVersion: string = store.codeVersion?.(place.entry) ?? "";
    const installation: string = record.query.installation ?? store.installation;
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
        const owned = asked?.own();
        return keepAnswer(request, record, place, {
          ...shared,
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
  const context: IAutoMovieCompilerQueryContext | undefined = request.context;
  record.busy = true;
  request.running.set(running, record.query.name);
  ++store.recordDepth;
  try {
    const owned = asked?.own();
    const key: IRecord["key"] = owned?.key ?? record.key;
    const liveKey: IRecord["key"] = asked?.live ?? key;
    const edges: IEdge[] = [];
    const lent: Set<IRecord> = new Set();
    const requestUse: { used: boolean } = { used: false };
    const answer: IAnswer = observeWork(
      store,
      store.observe && workOf(record, "execute", place.forest.revision, place.entry),
      () => {
        const { entry, view, base, forest, chain, owner, entryOwner }: IPlace = place;
        const start: IPlace = { entry, view, base, forest, chain, owner, entryOwner };
        const stampText: string = String(forest.stamp);
        const own: IFrame = {
          ...start,
          start,
          inner: [],
          inputScope: `${stampText.length}:${stampText}`,
          requestUse,
          edges,
          called: new Map(),
          inputs: new Map(),
          lent,
        };
        request.frame = own;
        request.context = createContext(request, own);
        return record.query.execute(request.context, liveKey, before?.value);
      },
    );
    if (record.query.key !== undefined && edges.length > 0)
      throw new Error(
        `Compiler query "${record.query.name}" uses a projected key and must read no declarations`,
      );
    return keepAnswer(request, record, place, {
      answer,
      before,
      edges,
      lent,
      usedRequest: requestUse.used,
      ...(owned && { input: { version, ...owned } }),
    });
  } catch (error) {
    discardIfEmpty();
    throw error;
  } finally {
    --store.recordDepth;
    request.frame = frame;
    request.context = context;
    request.running.delete(running);
    record.busy = false;
  }
}

/** The names from a running computation on, or nothing when it does not run. */
function namesFrom(
  request: IRequest,
  running: string,
): readonly string[] | undefined {
  if (!request.running.has(running)) return undefined;
  const all: readonly string[] = [...request.running.keys()];
  return [...request.running.values()].slice(all.indexOf(running));
}
