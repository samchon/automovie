import type { IAnswer } from "./IAnswer";
import type { IEdge } from "./IEdge";
import type { IOwnedInput } from "./IOwnedInput";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { SHARED_STORE } from "./SHARED_STORE";
import { acceptAnswer } from "./acceptAnswer";
import { charge } from "./charge";
import { chargeRecord } from "./chargeRecord";
import { dependencyOfRecord } from "./dependencyOfRecord";
import { durabilityOfEdges } from "./durabilityOfEdges";
import { forgetOwners } from "./forgetOwners";
import { hasNewlyKept } from "./hasNewlyKept";
import { linkEdges } from "./linkEdges";
import { measureValue } from "./measureValue";
import { placeOf } from "./placeOf";
import { refreshInputCharge } from "./refreshInputCharge";
import { remainingNonKept } from "./remainingNonKept";
import { sampleWorking } from "./sampleWorking";
import { scopeOfEdges } from "./scopeOfEdges";
import { traceLoans } from "./traceLoans";

/** Keep an answer with what it read. `input` is given when the record held another version. */
export function keepAnswer(request: IRequest, record: IRecord, place: IPlace, props: {
  readonly answer: IAnswer;
  /** The preceding execution of this unit may now be in a different record. */
  readonly before?: Pick<IAnswer, "value"> | null;
  readonly edges: readonly IEdge[];
  readonly lent?: ReadonlySet<IRecord>;
  readonly input?: Pick<IRecord, "version"> & IOwnedInput;
  readonly fromShared?: boolean;
  readonly fromArchive?: boolean;
  readonly loanTrace?: string | null;
  readonly restoredDependency?: string;
  readonly usedRequest?: boolean;
  readonly observesTrace?: boolean;
  readonly retry?: boolean;
}): IAnswer {
  const { store }: IRequest = request;
  forgetOwners(store);
  const { answer, edges, lent, input, fromShared, usedRequest }: typeof props = props;
  // Even an equal answer can have switched dependencies. A new record has no readers yet.
  if (record.serial !== 0) {
    request.borrowed = undefined;
    ++store.graphVersion;
  }
  const accepted: IAnswer = acceptAnswer(store, record, answer, props.before, request.projected);
  if (input) {
    // If execution (a child query or `acceptAnswer`) newly marked any owned input
    // object as `kept`, re-measure via `measureValue` so shared elements are
    // charged once under their kept owners rather than double-counted.
    const isOverlapped: boolean = input.scanned !== store.keptIds &&
      hasNewlyKept(store, input.objects, input.scanned, accepted.value);
    const { bytes, owners } = isOverlapped
      ? measureValue(store, input.key.input)
      : input;
    record.version = input.version;
    record.key = input.key;
    record.inputObjects = isOverlapped
      ? remainingNonKept(store, input.objects)
      : input.objects;
    record.inputScanned = store.keptIds;
    // An input of plain data belongs to its record alone. The parts that are kept
    // answers bring their own owners.
    owners.set(input.key, bytes);
    charge(store, record, "input", owners);
  } else {
    // On revalidation (`testRecord -> runRecord` without `asked`), a child query or
    // `acceptAnswer` may have newly marked a retained input object as `kept`.
    refreshInputCharge(store, record);
  }
  // A refused edit can leave the declaration and its change tier untouched.
  // Ordinary readers reuse the value and collect current findings separately.
  record.observesTrace = !!props.observesTrace;
  record.retry = !!props.retry;
  record.durability = record.observesTrace || record.retry ? 0 : durabilityOfEdges(edges, place.forest.kinds);
  record.scope = !record.retry && place.chain.length === 0 && !(record.observesTrace && place.forest.admissions.size)
    ? scopeOfEdges(store, edges, place.forest)
    : null;
  const ownScope: string = record.query.installation ?? store.installation;
  let mixedScope: boolean = Boolean(usedRequest);
  store.activeTrial?.debit("dependencies", record.lent.length + (lent?.size ?? 0));
  for (let i: number = 0; i < record.lent.length; ++i) {
    const child: IRecord = record.lent[i]!;
    if (!child.released && lent?.has(child)) continue;
    child.lenders?.delete(record);
    if (child.lenders?.size === 0) child.lenders = undefined;
  }
  // The frame already collected distinct children in read order. Reuse the
  // record's slots, updating reverse links only for new or moved children.
  let slot = 0;
  if (record.depCache) delete record.depCache;
  if (props.restoredDependency !== undefined) record.restoredDependency = props.restoredDependency;
  else if (record.restoredDependency !== undefined) delete record.restoredDependency;
  record.loanTrace = props.loanTrace;
  // A planned handoff may release a child before this frame returns. A shared
  // entry cannot retain the session's graph. Capture only under trace demand.
  if (record.loanTrace === undefined && lent?.size && store.traces.at(-1)?.complete && (request.plan || store.shared))
    record.loanTrace = traceLoans(lent, (child) => dependencyOfRecord(store, child), store.activeTrial);
  for (const child of lent ?? []) {
    const childScope: string = child.installation;
    if (!mixedScope && childScope !== "" && childScope !== ownScope)
      mixedScope = true;
    if (child.released) {
      if (record.loanTrace === undefined) record.loanTrace = null;
      continue;
    }
    if (record.lent[slot] !== child || child.lenders?.get(record) !== slot) {
      record.lent[slot] = child;
      child.lenders ??= new Map();
      child.lenders.set(record, slot);
    }
    ++slot;
  }
  record.lent.length = slot;
  linkEdges(request, record, edges);
  record.installation = mixedScope ? "\0" : ownScope;
  record.verified = place.forest.stamp;
  record.used = request.number;
  request.admitted.add(record);
  if (!mixedScope) shareRecord(request, record);
  chargeRecord(store, record);
  if (
    !fromShared &&
    // Flattening removes the original installation and loan boundaries.
    // Restoration is valid in this archive's scope only.
    !props.fromArchive &&
    !mixedScope &&
    store.shared !== undefined &&
    record.edges.length === 0 &&
    record.answer !== null &&
    (!record.query.opaque || record.query.shareable)
  ) {
    const codeVersion: string = store.bundle ?? "";
    // A callback can change the program during execution. Never put that
    // answer under the identity of either the new or the expired session.
    if (store.changedBundle || (store.codeVersion && store.codeVersion(place.entry) !== codeVersion)) {
      store.changedBundle = true;
      return accepted;
    }
    const shared = store.shared;
    const previous = shared.size;
    const tracked = store.trialShared;
    const overlap = tracked?.entries === previous ? tracked : undefined;
    shared[SHARED_STORE].write(
      record.query.name,
      codeVersion,
      record.version,
      record.answer,
      record.owners.answer,
      ownScope,
      slot > 0 ? record.loanTrace ?? null : record.loanTrace,
      store.charges,
      store.activeTrial,
      overlap && ((owner, bytes) => {
        overlap.bytes += Math.min(bytes, store.charges.get(owner)?.bytes ?? 0);
      }),
    );
    if (shared.size !== previous) {
      if (overlap) overlap.entries = shared.size;
      if (store.activeTrial) {
        sampleWorking(store);
        store.activeTrial.sample("retained", shared.bytes, shared[SHARED_STORE].owner);
      }
    }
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
