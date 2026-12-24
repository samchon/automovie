import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IPlace } from "./IPlace";
import type { IQuery } from "./IQuery";
import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import { createRecord } from "./createRecord";
import { findRecord } from "./findRecord";
import { keepAnswer } from "./keepAnswer";
import { placeOf } from "./placeOf";

/**
 * Keep an answer that was made elsewhere, as if it had been computed here. All that
 * it read stands in one list and holds in this place. What was computed on the way
 * is not known, so an edit of anything in the list computes the whole anew.
 */
export function placeAnswer(request: IRequest, query: IQuery, place: IPlace, props: {
  readonly asked: IAsked;
  readonly answer: IAnswer;
  readonly reads: readonly IRead[];
}): void {
  const { asked, answer, reads }: typeof props = props;
  const known: IRecord | undefined = findRecord(
    request.store,
    query,
    place,
    asked,
  );
  // The answer of this session is right and knows more about how it was made.
  if (
    known?.answer &&
    known.version === asked.version &&
    known.verified === place.forest.stamp
  )
    return;
  const key: IRecord["key"] = asked.own();
  const record: IRecord = known ??
    createRecord(query, place.entry, asked.version, key);
  if (!known) {
    record.address = placeOf(query, place.view, asked);
    request.store.records.set(record.address, record);
  }
  keepAnswer(request, record, place, {
    answer,
    input: { version: asked.version, key },
    edges: reads.map((read) => ({
      ...read,
      type: "input",
      inner: [],
      field: undefined,
    })),
  });
}
