import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { inputHolds } from "./inputHolds";
import { layOver } from "./layOver";
import { runRecord } from "./runRecord";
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
 * @reference snowleopard/build (MIT), `src/Build/Trace.hs`, `recordVT` and `verifyVT`,
 *   read on the branch `master` on 2026-12-23. The method is taken: an answer holds as
 *   long as everything that was recorded for it still gives the recorded value.
 * @reference salsa-rs/salsa 72657530fc98d6440bfd46efec7abe6c042b6b14 (Apache-2.0 or MIT),
 *   `src/function/maybe_changed_after.rs` lines 188 to 268 and 470 to 653. The order of
 *   the test and the run in passing are taken.
 */
export function testRecord(
  request: IRequest,
  record: IRecord,
  place: IPlace,
): "held" | "ran" | "taken" {
  const taken: boolean = record.used === request.number;
  if (
    record.verified !== place.forest.stamp &&
    record.edges.length &&
    !holds(request, record, place)
  ) {
    if (taken) return "taken";
    runRecord(request, record, place);
    return "ran";
  }
  record.verified = place.forest.stamp;
  record.used = request.number;
  return "held";
}

function holds(request: IRequest, record: IRecord, place: IPlace): boolean {
  request.store.observe?.(workOf(record, "verify", place.forest.revision));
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
  const { record, seconds }: typeof edge = edge;
  if (
    record.version !== edge.version ||
    record.busy ||
    testRecord(request, record, place) === "taken"
  )
    return false;
  if (record.serial === edge.serial) return true;
  // Both intervals count as closed, because a value at a joint belongs to both sides.
  if (!seconds || record.step?.from !== edge.serial
      || record.step.seconds.some((changed) => changed.start <= seconds.end && seconds.start <= changed.end))
    return false;
  edge.serial = record.serial;
  return true;
}
