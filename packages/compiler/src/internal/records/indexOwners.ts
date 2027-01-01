import type { IOwnerIndex } from "./IOwnerIndex";
import type { IRecord } from "./IRecord";
import { TrialExhausted } from "../job/TrialExhausted";
import type { IStore } from "./IStore";
import { canSortOwners } from "./canSortOwners";
import { chargeMetadata } from "./chargeMetadata";
import type { IForest } from "./inputs/IForest";
import { linkOwners } from "./linkOwners";
import { scopeHolds } from "./scopeHolds";
import { sharedBytes } from "./sharedBytes";

/**
 * Only a positive current-member proof can survive an edit without a visit.
 * A miss, index read, inline overlay, pin-only proof or wide scope stays in
 * the ordinary walk. An addressless link needs the whole graph.
 */
export function indexOwners(
  store: IStore,
  forestsOf: (entry: string) => Iterable<IForest>,
  ordered?: readonly IRecord[],
): void {
  // Three index references, one map entry with order and count per record,
  // and room for every record to return to the pending set.
  const bytes: number = 24 + 40 * store.records.size;
  if (store.records.size < 2 || bytes > store.capacity - store.bytes) return;
  const trial = store.activeTrial;
  const refused = (): boolean => trial?.checkpoint !== undefined &&
    (trial.usage().exceeded !== null || trial.usage().incomplete);
  if (refused()) return;
  const control = trial && (trial as unknown as Record<symbol, {
    optional?<T>(run: () => T): T;
    wouldExceedRetained?(owner: object | undefined, projectedLocal: number): boolean;
  } | undefined>)[Symbol.for("automovie.compiler.trial.cleanup")];
  const build = (): void => {
    const raw = trial;
    const checked = raw?.checkpoint ? new Proxy(raw, {
      get(target, property, receiver): unknown {
        if (property === "debit")
          return (resource: Parameters<typeof target.debit>[0], count?: number): boolean => {
            const ok = target.debit(resource, count);
            if (!ok) target.checkpoint!("rebuilding the owner index");
            return ok;
          };
        const value: unknown = Reflect.get(target, property, receiver);
        return typeof value === "function" ? value.bind(target) : value;
      },
    }) : raw;
    const savedTrial = store.activeTrial;
    if (checked && checked !== savedTrial) store.activeTrial = checked;
    let releases: (() => void)[] | undefined;
    try {
      releases = checked && [checked.reserve(bytes)];
      if (refused()) {
        releases?.[0]?.();
        releases = undefined;
        return;
      }
      prepareIndex(store, forestsOf, bytes, releases, ordered);
    } finally {
      store.activeTrial = savedTrial;
      // Rejected proofs and failures have no retained owner.
      if (releases) for (const release of releases) release();
    }
  };
  try {
    if (control?.optional) control.optional(build);
    else build();
  } catch (error) {
    if (!(error instanceof TrialExhausted)) throw error;
  }
}

function prepareIndex(
  store: IStore,
  forestsOf: (entry: string) => Iterable<IForest>,
  bytes: number,
  releases: (() => void)[] | undefined,
  ordered: readonly IRecord[] | undefined,
): void {
  const trial = store.activeTrial;
  trial?.debit("operations", ordered?.length ?? store.records.size);
  trial?.debit("traversed", 8 * (ordered?.length ?? store.records.size));
  const index: IOwnerIndex = { pending: new Set(), byMember: new WeakMap(), slots: new Map() };
  for (const record of ordered ?? store.records.values())
    if (!record.released) index.slots.set(record, { order: index.slots.size, incoming: 0 });
  const current: Map<string, IForest | null> = new Map();
  function firstForest(entry: string): IForest | null {
    const known = current.get(entry);
    if (known !== undefined) return known;
    for (const forest of forestsOf(entry)) {
      current.set(entry, forest);
      return forest;
    }
    current.set(entry, null);
    return null;
  }
  for (const record of index.slots.keys()) {
    trial?.debit("dependencies");
    const { scope, entry } = record;
    const forest = !record.retry && !record.observesTrace && scope && scope.members.length &&
      !scope.collections.length ? firstForest(entry) : null;
    if (!forest || !scope || !scopeHolds(store, scope, forest, true)) {
      index.pending.add(record);
      // No later proof can reduce the number already pending.
      if (!canSortOwners(index.pending.size, index.slots.size)) return;
      continue;
    }
    if (!linkOwners(index, record, 1, trial)) return;
    for (const [collection, id] of scope.members) {
      trial?.debit("dependencies");
      const member = forest.collections.get(collection)!.members.get(id)!;
      const users = index.byMember.get(member);
      const added = users ? 8 : 24;
      bytes += added;
      if (bytes > store.capacity - store.bytes) return;
      if (trial && releases) releases.push(trial.reserve(added));
      if (users) users.push(record);
      else index.byMember.set(member, [record]);
    }
  }
  // A pending record might lead through an addressless record to a pending
  // descendant. Use the complete walk whenever that cut would lose a link.
  for (const record of index.pending) {
    for (const edge of record.edges) {
      trial?.debit("dependencies");
      if (edge.type === "record" && !index.slots.has(edge.record)) return;
    }
    for (const child of record.lent) {
      trial?.debit("dependencies");
      if (!child.released && !index.slots.has(child)) return;
    }
  }
  // Optional acceleration is abandoned on bounded refusal; the ordinary walk remains.
  if (trial?.checkpoint !== undefined) {
    const projectedWorking = (store.trialRoots ?? 0) + store.bytes + bytes +
      (store.trialWorkspace ?? 0) - sharedBytes(store);
    const control = trial as unknown as Record<symbol, {
      wouldExceedRetained?(owner: object | undefined, projectedLocal: number): boolean;
    } | undefined>;
    const retainedControl = control[Symbol.for("automovie.compiler.trial.cleanup")];
    if (trial.usage().exceeded !== null || trial.usage().incomplete) return;
    if (retainedControl?.wouldExceedRetained) {
      if (retainedControl.wouldExceedRetained(store.trialOwner, projectedWorking)) return;
    } else if (projectedWorking > trial.usage().limits.retained) return;
  }
  // Transfer the same storage to the session before sampling the new owner.
  if (releases) {
    for (const release of releases) release();
    releases.length = 0;
  }
  chargeMetadata(store, index, bytes);
  store.ownerIndex = index;
}
