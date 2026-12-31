import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { canBorrow } from "./canBorrow";
import { chargeEdges } from "./chargeEdges";
import { durabilityOfEdges } from "./durabilityOfEdges";
import { hasInlineAdmissions } from "./hasInlineAdmissions";
import { inputHolds } from "./inputHolds";
import { layOver } from "./layOver";
import { refreshInputCharge } from "./refreshInputCharge";
import { runRecord } from "./runRecord";
import { scopeHolds } from "./scopeHolds";
import { scopeOfEdges } from "./scopeOfEdges";
import { workOf } from "./workOf";

/**
 * Make a record right for the declarations of a place. `held`: everything that it
 * read is equal there. `ran`: something was not, so it was made anew. `taken`: it
 * would have to be made anew, but this request uses it for other declarations. Then
 * it stays as it is, because who read it there still counts on it.
 *
 * What was read is tested in the order in which it was read. While the earlier
 * reads are equal the computation would go on in the same way, so an answer that
 * has to be made anew on the way is one that it would ask for.
 *
 * @reference [Build Systems a la Carte](https://github.com/snowleopard/build): verifying recorded dependency traces in read order.
 * @reference [Salsa](https://github.com/salsa-rs/salsa): ordered dependency verification with incremental re-execution on first change.
 */
export function testRecord(
  request: IRequest,
  record: IRecord,
  place: IPlace,
): "held" | "ran" | "taken" {
  if (current(request, record, place)) return "held";
  const stack: ICheck[] = [];
  function enter(child: IRecord, at: IPlace): void {
    request.store.observe?.(
      workOf(child, "verify", at.forest.revision, at.entry),
    );
    const step: ICheck = {
      record: child, place: at, index: 0, inline: false, changed: false,
    };
    // A trace subscriber needs the original observations, even when
    // recalculated children returned the same answer.
    if (child.retry) step.changed = true;
    else if (child.observesTrace) {
      step.changed = at.chain.length !== 0 || at.forest.admissions.size !== 0 ||
        child.scope === null || !scopeHolds(request.store, child.scope, at.forest);
      step.inline = !!child.inlineAdmissions;
      step.index = child.edges.length;
    }
    child.busy = true;
    stack.push(step);
  }
  enter(record, place);
  try {
    for (;;) {
      const step: ICheck = stack[stack.length - 1]!;
      const owner: IRecord = step.record;
      const edge: IEdge | undefined = owner.edges[step.index];
      if (step.changed || !edge) {
        stack.pop();
        owner.busy = false;
        let state: "held" | "ran" | "taken" = "held";
        if (step.changed) {
          if (owner.used === request.number) state = "taken";
          else {
            runRecord(request, owner, step.place);
            state = "ran";
          }
        } else {
          // Equal child answers can now read different members or overlays.
          owner.inlineAdmissions = step.inline;
          owner.durability = owner.observesTrace
            ? 0 : durabilityOfEdges(owner.edges, step.place.forest.kinds);
          owner.scope = step.place.chain.length === 0
            ? scopeOfEdges(request.store, owner.edges, step.place.forest)
            : null;
          chargeEdges(request.store, owner);
          mark(request, owner, step.place);
        }
        if (!stack.length) return state;
        const parent: ICheck = stack[stack.length - 1]!;
        const read: IEdge = parent.record.edges[parent.index++]!;
        parent.changed = state === "taken" || owner.retry === true || read.type !== "record" ||
          owner.serial !== read.serial ||
          (read.borrowed === true && !canBorrow(request, owner, parent.borrowed!));
        parent.borrowed = undefined;
        parent.inline ||= hasInlineAdmissions(read);
        continue;
      }

      request.store.activeTrial?.debit("dependencies");
      const at: IPlace = layOver(request, step.place, edge.inner);
      if (edge.type === "input") step.changed = !inputHolds(at.forest, edge, request, true, request.store.activeTrial);
      else {
        const child: IRecord = edge.record;
        if (child.released || child.busy || child.retry || child.version !== edge.version) {
          step.changed = true;
          continue;
        }
        if (edge.borrowed) {
          if (child.serial !== edge.serial) {
            step.changed = true;
            continue;
          }
          let visible: boolean = false;
          if (!canBorrow(request, child, at, ({ root }) => {
            visible = root !== undefined && at.forest.roots.get(root) === at.base.roots.get(root);
          })) {
            // A shadowed input cannot justify running a lender in the caller's view.
            const view: string = `${at.entry.length}:${at.entry}:`;
            if (!visible || child.verified >= at.base.stamp || !at.view.startsWith(view + "|")) {
              step.changed = true;
              continue;
            }
            const base: IPlace = {
              entry: at.entry, view, base: at.base, forest: at.base,
              chain: [], owner: at.entryOwner,
            };
            if (!current(request, child, base)) {
              step.borrowed = at;
              enter(child, base);
              continue;
            }
            step.changed = !canBorrow(request, child, at);
          }
        } else if (!current(request, child, at)) {
          enter(child, at);
          continue;
        } else step.changed = child.serial !== edge.serial;
      }
      step.inline ||= hasInlineAdmissions(edge);
      ++step.index;
    }
  } finally {
    for (const step of stack) step.record.busy = false;
  }
}

interface ICheck {
  readonly record: IRecord;
  readonly place: IPlace;
  index: number;
  inline: boolean;
  changed: boolean;
  borrowed?: IPlace;
}

/** Skip a walk when the revision or the exact sparse read scope still holds. */
function current(request: IRequest, record: IRecord, place: IPlace): boolean {
  if (record.retry) return record.used === request.number && record.verified === place.forest.stamp;
  if (record.verified !== place.forest.stamp && record.edges.length) {
    if (record.durability !== 1 && record.durability !== 2) return false;
    if (place.chain.length || record.verified >= place.forest.stamp) return false;
    if (place.forest.changedAt[record.durability] > record.verified &&
        (!record.scope || !scopeHolds(request.store, record.scope, place.forest)))
      return false;
  }
  mark(request, record, place);
  return true;
}

function mark(request: IRequest, record: IRecord, place: IPlace): void {
  record.verified = place.forest.stamp;
  record.used = request.number;
  refreshInputCharge(request.store, record);
}
