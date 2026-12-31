import type { IAsked } from "./IAsked";
import type { IPlace } from "./IPlace";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { placeOf } from "./placeOf";

/** Find the record of an input: the one common to all entries, or the one of this view. */
export function findRecord(
  store: IStore,
  query: IQuery,
  place: IPlace,
  asked: IAsked,
  unit?: string,
): IRecord | undefined {
  // An identity groups multiple versions in one view. shareRecord never
  // publishes these units at the common address.
  if (unit !== undefined) return store.records.get(unit);
  return store.records.get(placeOf(query, "", asked)) ??
    store.records.get(placeOf(query, place.view, asked));
}
