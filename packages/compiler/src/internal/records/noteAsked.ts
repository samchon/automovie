import type { IAnswer } from "./IAnswer";
import type { IArchive } from "./IArchive";
import type { IArchiveRow } from "./IArchiveRow";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { collectInputs } from "./collectInputs";
import { rowKey } from "./rowKey";

/**
 * Note an answer that a kept result is made from.
 *
 * What a plain computation asks on its way stands in its own answer already. A runtime
 * object cannot be stored, so in its place stand the answers that it is made from.
 */
export function noteAsked({ store, running, frame }: IRequest, record: IRecord): void {
  const { archive }: IStore = store;
  if (!archive) return;
  for (const name of running.values())
    if (!store.queries.get(name)?.opaque) return;
  // Over other declarations a record may have read other places for an equal answer.
  const stamp: number = frame!.forest.stamp;
  if (archive.bases.stamp !== stamp)
    archive.bases = { stamp, known: new Map() };
  note(archive, record);
}

function note(archive: IArchive, record: IRecord): void {
  const { query, version, answer }: IRecord = record;
  if (!answer || archive.noted.get(record) === version) return;
  archive.noted.set(record, version);
  if (query.opaque) {
    for (const edge of record.edges)
      if (edge.type === "record") note(archive, edge.record);
    return;
  }
  const reads = collectInputs(record, archive.bases.known);
  if (reads === null) return;
  const row: Omit<IArchiveRow, "answer"> & { readonly answer: IAnswer } = {
    name: query.name,
    version,
    reads,
    answer,
  };
  archive.asked.set(rowKey(row), row);
}
