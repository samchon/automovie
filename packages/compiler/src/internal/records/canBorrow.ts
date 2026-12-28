import type { IInputEdge } from "./IInputEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { inputHolds } from "./inputHolds";
import { layOver } from "./layOver";
import { recordHolds } from "./recordHolds";

/** Check a lender without changing its entry stamp. Each inner declaration selects its own forest. */
export function canBorrow(
  request: IRequest,
  record: IRecord,
  place: IPlace,
  changed?: (edge: IInputEdge) => void,
): boolean {
  const forests = request.borrowed ??= new Map();
  let tested = forests.get(place.forest);
  if (!tested) forests.set(place.forest, (tested = new Map()));
  return recordHolds(record, place.forest, tested, request, (edge) => {
    const inner = layOver(request, place, edge.inner);
    return edge.type === "input"
      ? inputHolds(inner.forest, edge, request, false)
      : edge.record.version === edge.version && edge.record.serial === edge.serial &&
        canBorrow(request, edge.record, inner);
  }, changed);
}
