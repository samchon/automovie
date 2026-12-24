import type { IAnswer } from "./IAnswer";
import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { acceptAnswer } from "./acceptAnswer";
import { charge } from "./charge";
import { linkEdges } from "./linkEdges";
import { measureValue } from "./measureValue";
import { placeOf } from "./placeOf";

/** Keep an answer with what it read. `input` is given when the record held another version. */
export function keepAnswer(request: IRequest, record: IRecord, place: IPlace, props: {
  readonly answer: IAnswer;
  readonly edges: readonly IEdge[];
  readonly input?: Pick<IRecord, "version" | "key">;
}): IAnswer {
  const { store }: IRequest = request;
  const { answer, edges, input }: typeof props = props;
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
  record.verified = place.forest.stamp;
  record.used = request.number;
  record.visited = true;
  request.admitted.add(record);
  shareRecord(request, record);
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
