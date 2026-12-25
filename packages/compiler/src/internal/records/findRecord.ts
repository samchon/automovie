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
): IRecord | undefined {
  return store.records.get(placeOf(query, "", asked)) ??
    store.records.get(placeOf(query, place.view, asked));
}
