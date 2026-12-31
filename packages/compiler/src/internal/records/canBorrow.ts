import type { IInputEdge } from "./IInputEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { recordHolds } from "./recordHolds";

/** Check a lender without changing its entry stamp. Each inner declaration selects its own forest. */
export function canBorrow(
  request: IRequest,
  record: IRecord,
  place: IPlace,
  changed?: (edge: IInputEdge) => void,
): boolean {
  request.borrowed ??= new Map();
  const forests = request.borrowed;
  let tested = forests.get(place.forest);
  if (!tested) forests.set(place.forest, (tested = new Map()));
  return recordHolds(record, place.forest, tested, request, { request, place }, changed);
}
