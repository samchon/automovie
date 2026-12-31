import type { IAnswer } from "./IAnswer";
import type { IArchive } from "./IArchive";
import type { IArchiveRow } from "./IArchiveRow";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { collectInputs } from "./collectInputs";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { rowKey } from "./rowKey";

/**
 * Note an answer that a kept result is made from.
 *
 * What a plain computation asks on its way stands in its own answer already. A runtime
 * object cannot be stored, so in its place stand the answers that it is made from.
 */
export function noteAsked({ store, plainDepth, frame }: IRequest, record: IRecord): void {
  const { archive }: IStore = store;
  if (!archive || plainDepth) return;
  // Over other declarations a record may have read other places for an equal answer.
  const stamp: number = frame!.forest.stamp;
  const traced: boolean = store.traces.at(-1)?.complete === true;
  if (archive.bases.stamp !== stamp || archive.bases.graphVersion !== store.graphVersion ||
      archive.bases.traced !== traced) {
    archive.bases = { stamp, graphVersion: store.graphVersion, traced, known: new Map() };
    archive.noted.clear();
  }
  const pending: IRecord[] = [record];
  while (pending.length) {
    store.activeTrial?.debit("dependencies");
    const current: IRecord = pending.pop()!;
    if (!current.answer || archive.noted.get(current) === current.trace) continue;
    archive.noted.set(current, current.trace);
    if (current.query.opaque) {
      store.activeTrial?.debit("dependencies", current.edges.length);
      for (let i: number = current.edges.length - 1; i >= 0; --i) {
        const edge = current.edges[i]!;
        if (edge.type === "record") pending.push(edge.record);
      }
    } else note(store, archive, current, current.answer);
  }
}

function note(store: IStore, archive: IArchive, record: IRecord, answer: IAnswer): void {
  const { query, version }: IRecord = record;
  const reads = collectInputs(record, archive.bases.known, store.activeTrial);
  if (reads === null) return;
  const dependency = store.traces.at(-1)?.complete
    ? dependencyOfRecord(store, record).digest
    : record.restoredDependency;
  const row: Omit<IArchiveRow, "answer"> & { readonly answer: IAnswer } = {
    name: query.name,
    version,
    reads,
    answer,
    ...(dependency && { dependency }),
  };
  const key: string = rowKey(row, archive.table);
  store.activeTrial?.debit("dependencies");
  // An untraced repeat must not erase the original graph sealed for a
  // traced occurrence of these same dependencies.
  if (dependency || !archive.asked.get(key)?.dependency) archive.asked.set(key, row);
}
