import type { IInputEdge } from "./IInputEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { inputHolds } from "./inputHolds";
import type { IForest } from "./inputs/IForest";
import type { ISelection } from "./inputs/ISelection";
import { layOver } from "./layOver";
import { scopeHolds } from "./scopeHolds";

/** Whether everything that an answer was made from is still the same in some declarations. */
export function recordHolds(
  record: IRecord,
  forest: IForest,
  tested: Map<IRecord, boolean>,
  selection: ISelection,
  inner?: { readonly request: IRequest; readonly place: IPlace },
  changed?: (edge: IInputEdge) => void,
  store?: IStore,
): boolean {
  const pending: ICheck[] = [];
  const trial = (inner?.request.store ?? store)?.activeTrial;
  const active: Set<IRecord> | undefined = inner && new Set();
  function enter(next: IRecord, place?: IPlace): boolean {
    if (next.released || next.busy || next.retry) return false;
    const scope: IForest = place?.forest ?? forest;
    let proofs = tested;
    if (inner && scope !== forest) {
      inner.request.borrowed ??= new Map();
      const views = inner.request.borrowed;
      const known = views.get(scope);
      if (known) proofs = known;
      else views.set(scope, proofs = new Map());
    }
    const before: boolean | undefined = proofs.get(next);
    if (before !== undefined) return before;
    if (active?.has(next)) return false;
    if (store && !inner && !(next.observesTrace && forest.admissions.size) &&
        next.scope && scopeHolds(store, next.scope, forest)) {
      tested.set(next, true);
      return true;
    }
    // Only the observed view can substitute for a trace subscriber.
    if (next.observesTrace && next.verified !== scope.stamp) return false;
    active?.add(next);
    proofs.set(next, false);
    pending.push({ record: next, index: 0, proofs, place });
    return true;
  }
  try {
    if (!enter(record, inner?.place)) return false;
    while (pending.length) {
      const current: ICheck = pending[pending.length - 1]!;
      const edge = current.record.edges[current.index++];
      if (!edge) {
        current.proofs.set(current.record, true);
        active?.delete(current.record);
        pending.pop();
        continue;
      }
      trial?.debit("dependencies");
      if (edge.inner.length && !inner) return false;
      const at: IPlace | undefined = edge.inner.length
        ? layOver(inner!.request, current.place!, edge.inner)
        : current.place;
      if (edge.type === "record") {
        if (edge.record.version !== edge.version || edge.record.serial !== edge.serial ||
            !enter(edge.record, at)) return false;
      } else if (!inputHolds(at?.forest ?? forest, edge, selection, false, trial)) {
        // A miss under a shadow cannot be used to reopen the entry lender.
        if (at === inner?.place) changed?.(edge);
        return false;
      }
    }
    return true;
  } finally {
    // Borrowing can fail because a child is temporarily busy. Only
    // completed proofs can survive another attempt in the same request.
    if (inner) for (const step of pending) step.proofs.delete(step.record);
  }
}

interface ICheck {
  readonly record: IRecord;
  readonly proofs: Map<IRecord, boolean>;
  readonly place: IPlace | undefined;
  index: number;
}
