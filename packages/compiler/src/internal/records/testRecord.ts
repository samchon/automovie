import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { NO_OWNERS } from "./NO_OWNERS";
import { canBorrow } from "./canBorrow";
import { charge } from "./charge";
import { durabilityOfEdges } from "./durabilityOfEdges";
import { inputHolds } from "./inputHolds";
import { layOver } from "./layOver";
import { measureEdges } from "./measureEdges";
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
  const taken: boolean = record.used === request.number;
  if (record.verified !== place.forest.stamp && record.edges.length) {
    if (
      (record.durability === 1 || record.durability === 2) &&
      place.chain.length === 0 &&
      record.verified < place.forest.stamp &&
      (place.forest.changedAt[record.durability] <= record.verified ||
        (record.scope !== null &&
          scopeHolds(request.store, record.scope, place.forest)))
    ) {
      record.verified = place.forest.stamp;
      record.used = request.number;
      refreshInputCharge(request.store, record);
      return "held";
    }
    if (!holds(request, record, place)) {
      if (taken) return "taken";
      runRecord(request, record, place);
      return "ran";
    }
    // A child can keep its answer while changing which inputs it reads.
    record.durability = durabilityOfEdges(record.edges, place.forest.kinds);
    record.scope = place.chain.length === 0
      ? scopeOfEdges(request.store, record.edges, place.forest)
      : null;
    const edgeBytes: number = measureEdges(record.edges, record.scope, record.lent.length);
    charge(
      request.store,
      record,
      "edges",
      edgeBytes > 0 ? new Map([[record, edgeBytes]]) : NO_OWNERS,
    );
  }
  record.verified = place.forest.stamp;
  record.used = request.number;
  refreshInputCharge(request.store, record);
  return "held";
}

function holds(request: IRequest, record: IRecord, place: IPlace): boolean {
  request.store.observe?.(
    workOf(record, "verify", place.forest.revision, place.entry),
  );
  record.busy = true;
  try {
    return record.edges.every((edge) =>
      edgeHolds(request, edge, layOver(request, place, edge.inner)),
    );
  } finally {
    record.busy = false;
  }
}

function edgeHolds(request: IRequest, edge: IEdge, place: IPlace): boolean {
  if (edge.type === "input") return inputHolds(place.forest, edge, request);
  const { record }: typeof edge = edge;
  if (edge.borrowed) {
    if (record.version !== edge.version || record.serial !== edge.serial ||
        record.released || record.busy) return false;
    // Recheck at the entry only for a changed read that is visible there too.
    // A shadowed input, an index below an overlay or a busy child gives no such proof.
    let visible = false;
    if (canBorrow(request, record, place, ({ root }) => {
      visible = root !== undefined && place.forest.roots.get(root) === place.base.roots.get(root);
    })) return true;
    const view = `${place.entry.length}:${place.entry}:`;
    if (!visible || record.verified >= place.base.stamp || !place.view.startsWith(view + "|")) return false;
    const entry: IPlace = {
      entry: place.entry, view, base: place.base, forest: place.base,
      chain: [], owner: place.entryOwner,
    };
    return testRecord(request, record, entry) !== "taken" &&
      record.serial === edge.serial && canBorrow(request, record, place);
  }
  return record.version === edge.version &&
    !record.busy &&
    testRecord(request, record, place) !== "taken" &&
    record.serial === edge.serial;
}
