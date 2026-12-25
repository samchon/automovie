import type { IAnswer } from "./IAnswer";
import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { SHARED_STORE } from "./SHARED_STORE";
import { acceptAnswer } from "./acceptAnswer";
import { charge } from "./charge";
import { durabilityOfEdges } from "./durabilityOfEdges";
import { linkEdges } from "./linkEdges";
import { measureValue } from "./measureValue";
import { placeOf } from "./placeOf";

/** Keep an answer with what it read. `input` is given when the record held another version. */
export function keepAnswer(request: IRequest, record: IRecord, place: IPlace, props: {
  readonly answer: IAnswer;
  readonly edges: readonly IEdge[];
  readonly input?: Pick<IRecord, "version" | "key"> & {
    readonly bytes?: number;
    readonly owners?: ReadonlyMap<object, number>;
    readonly objects?: ReadonlySet<object>;
  };
  readonly fromShared?: boolean;
}): IAnswer {
  const { store }: IRequest = request;
  const { answer, edges, input, fromShared }: typeof props = props;
  const accepted: IAnswer = acceptAnswer(store, record, answer);
  if (input) {
    // If execution (a child query or `acceptAnswer`) newly marked any owned input
    // object as `kept`, re-measure via `measureValue` so shared elements are
    // charged once under their kept owners rather than double-counted.
    const overlappedKept: boolean =
      input.objects === undefined || hasNewlyKept(store, input.objects);
    const measured =
      !overlappedKept && input.bytes !== undefined && input.owners !== undefined
        ? { bytes: input.bytes, owners: input.owners }
        : measureValue(store, input.key.input);
    record.version = input.version;
    record.key = input.key;
    record.inputObjects = remainingNonKept(store, input.objects);
    // An input of plain data belongs to its record alone. The parts that are kept
    // answers bring their own owners.
    charge(
      store,
      record,
      "input",
      new Map([...measured.owners, [input.key, measured.bytes]]),
    );
  } else if (hasNewlyKept(store, record.inputObjects)) {
    // On revalidation (`testRecord -> runRecord` without `asked`), a child query or
    // `acceptAnswer` may have newly marked a retained input object as `kept`.
    const measured = measureValue(store, record.key.input);
    record.inputObjects = remainingNonKept(store, record.inputObjects);
    charge(
      store,
      record,
      "input",
      new Map([...measured.owners, [record.key, measured.bytes]]),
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

/** True if any owned non-kept input object became `kept` during execution or `acceptAnswer`. */
function hasNewlyKept(
  store: IStore,
  objects: ReadonlySet<object> | undefined,
): boolean {
  if (objects === undefined) return false;
  for (const item of objects)
    if (store.kept.has(item)) return true;
  return false;
}

/** Drop objects already in `store.kept` from the tracked non-kept set without allocating when unchanged. */
function remainingNonKept(
  store: IStore,
  objects: ReadonlySet<object> | undefined,
): ReadonlySet<object> | undefined {
  if (objects === undefined || objects.size === 0) return objects;
  let filtered: Set<object> | undefined;
  for (const item of objects) {
    if (store.kept.has(item)) {
      if (filtered === undefined) {
        filtered = new Set();
        for (const prior of objects) {
          if (prior === item) break;
          filtered.add(prior);
        }
      }
    } else if (filtered !== undefined) {
      filtered.add(item);
    }
  }
  return filtered ?? objects;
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
