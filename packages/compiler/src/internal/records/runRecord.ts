import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IEdge } from "./IEdge";
import type { IFrame } from "./IFrame";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { createContext } from "./createContext";
import { keepAnswer } from "./keepAnswer";
import { observeWork } from "./observeWork";
import { refuseRing } from "./refuseRing";
import { restoreAnswer } from "./restoreAnswer";
import { workOf } from "./workOf";

/**
 * Run the computation of a record and keep what it answers and what it read. The answer
 * of an earlier process takes the place of the run where it is right.
 *
 * A run that throws leaves a record as it was, and gives up one that never held an
 * answer.
 *
 * @reference salsa-rs/salsa 72657530fc98d6440bfd46efec7abe6c042b6b14 (Apache-2.0 or MIT),
 *   `src/active_query.rs` lines 100 to 200. The method is taken: reads are written
 *   down in their order while the computation runs.
 */
export function runRecord(
  request: IRequest,
  record: IRecord,
  place: IPlace,
  asked?: IAsked,
): IAnswer {
  const { store }: IRequest = request;
  const version: string = asked?.version ?? record.version;
  const running: string = `${record.query.name.length}:${record.query.name}|${place.forest.stamp}|${version}`;
  const names: readonly string[] | undefined = namesFrom(request, running);
  if (names) return refuseRing(request, names);
  const saved: ReturnType<typeof restoreAnswer> = restoreAnswer(
    request,
    record.query,
    version,
    place,
  );
  if (saved) {
    store.observe?.(workOf(record, "reuse", place.forest.revision));
    return keepAnswer(request, record, place, {
      ...saved,
      ...(asked && { input: { version, key: asked.own() } }),
    });
  }
  const frame: IFrame | undefined = request.frame;
  const context: IAutoMovieCompilerQueryContext | undefined = request.context;
  record.busy = true;
  request.running.set(running, record.query.name);
  try {
    const key: IRecord["key"] = asked?.own() ?? record.key;
    const edges: IEdge[] = [];
    const answer: IAnswer = observeWork(
      store,
      workOf({ ...record, key }, "execute", place.forest.revision),
      () => {
        const { entry, view, base, forest, chain, owner }: IPlace = place;
        const start: IPlace = { entry, view, base, forest, chain, owner };
        const own: IFrame = {
          ...start,
          start,
          inner: [],
          edges,
          called: new Map(),
        };
        request.frame = own;
        request.context = createContext(request, own);
        return record.query.execute(request.context, key);
      },
    );
    return keepAnswer(request, record, place, {
      answer,
      edges,
      ...(asked && { input: { version, key } }),
    });
  } catch (error) {
    if (record.serial === 0 && record.address !== null) {
      store.records.delete(record.address);
      record.address = null;
    }
    throw error;
  } finally {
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
