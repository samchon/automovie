import type { IAnswer } from "./IAnswer";
import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { SHARED_STORE } from "./SHARED_STORE";
import { acceptAnswer } from "./acceptAnswer";
import { charge } from "./charge";
import { durabilityOf } from "./inputs/durabilityOf";
import { linkEdges } from "./linkEdges";
import { measureValue } from "./measureValue";
import { placeOf } from "./placeOf";

/** Keep an answer with what it read. `input` is given when the record held another version. */
export function keepAnswer(request: IRequest, record: IRecord, place: IPlace, props: {
  readonly answer: IAnswer;
  readonly edges: readonly IEdge[];
  readonly input?: Pick<IRecord, "version" | "key">;
  readonly fromShared?: boolean;
}): IAnswer {
  const { store }: IRequest = request;
  const { answer, edges, input, fromShared }: typeof props = props;
  const accepted: IAnswer = acceptAnswer(store, record, answer);
  if (input) {
    const measured: ReturnType<typeof measureValue> = measureValue(
      store,
      input.key.input,
    );
    record.version = input.version;
    record.key = input.key;
    // An input of plain data belongs to its record alone. The parts that are kept
    // answers bring their own owners.
    charge(
      store,
      record,
      "input",
      new Map([...measured.owners, [input.key, measured.bytes]]),
    );
  }
  linkEdges(request, record, edges);
  record.durability = durabilityOfEdges(edges);
  record.verified = place.forest.stamp;
  record.used = request.number;
  record.visited = true;
  request.admitted.add(record);
  shareRecord(request, record);
  if (
    !fromShared &&
    store.shared !== undefined &&
    record.edges.length === 0 &&
    record.answer !== null &&
    (!record.query.opaque || record.query.shareable)
  ) {
    let bytes: number = 0;
    for (const size of record.owners.answer.values()) bytes += size;
    const codeVersion: string = store.codeVersion?.(place.entry) ?? "";
    store.shared[SHARED_STORE].write(
      record.query.name,
      codeVersion,
      record.version,
      record.answer,
      bytes > 0 ? bytes : 1024,
    );
  }
  return accepted;
}

/** An answer that read nothing holds for every entry and every inline declaration. */
function shareRecord({ store }: IRequest, record: IRecord): void {
  if (record.query.identity || record.edges.length) return;
  const common: string = placeOf(record.query, "", {
    identity: record.version,
  });
  if (record.address === common || store.records.has(common)) return;
  if (record.address !== null) store.records.delete(record.address);
  record.address = common;
  store.records.set(common, record);
}

/** Compute the Salsa durability tier of a record from its recorded edges. */
function durabilityOfEdges(edges: readonly IEdge[]): 0 | 1 | 2 | 3 {
  if (edges.length === 0) return 3;
  let tier: 0 | 1 | 2 = 2;
  for (const edge of edges) {
    if (edge.inner.length > 0) return 0;
    if (edge.type === "input") {
      const colon: number = edge.collection.indexOf(":");
      const length: number = Number(edge.collection.slice(0, colon));
      const type: string = edge.collection.slice(colon + 1, colon + 1 + length);
      const next: 0 | 1 | 2 = durabilityOf(type);
      if (next < tier) tier = next;
    } else if (edge.record.durability < tier) {
      tier = edge.record.durability as 0 | 1 | 2;
    }
    if (tier === 0) return 0;
  }
  return tier;
}
