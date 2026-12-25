import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";
import type { IArchiveRow } from "./IArchiveRow";
import type { IInputEdge } from "./IInputEdge";
import type { IPlace } from "./IPlace";
import type { IQuery } from "./IQuery";
import type { IRequest } from "./IRequest";
import { archiveKey } from "./archiveKey";
import { inputHolds } from "./inputHolds";

/**
 * Take the answer of an earlier process in place of a run, if everything that it read
 * there is equal here. Only then is it decoded.
 *
 * What was computed on the way is not known, so an edit of anything that it read computes
 * the whole anew.
 *
 * @reference [Shake](https://github.com/snowleopard/build): an answer is used again when
 *   every input that was recorded for it has the same content (`constructCT`).
 */
export function restoreAnswer(
  request: IRequest,
  query: IQuery,
  version: string,
  place: IPlace,
): { readonly answer: IAnswer; readonly edges: readonly IInputEdge[] } | undefined {
  const row: IArchiveRow | undefined = request.store.archive?.saved
    .get(archiveKey(query.name, version))
    ?.find(({ reads }) => reads.every((read) => inputHolds(place.forest, read, request)));
  return row && {
    answer: Plain.decodePlainContent(row.answer) as IAnswer,
    edges: row.reads.map((read): IInputEdge => ({
      ...read,
      type: "input",
      inner: [],
      field: undefined,
    })),
  };
}
