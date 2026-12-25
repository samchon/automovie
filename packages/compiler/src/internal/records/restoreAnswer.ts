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
  const bucket: IArchiveRow[] | undefined = request.store.archive?.saved.get(
    archiveKey(query.name, version),
  );
  if (!bucket) return undefined;
  for (let i: number = 0; i < bucket.length; ++i) {
    const row: IArchiveRow = bucket[i]!;
    if (!row.reads.every((read) => inputHolds(place.forest, read, request)))
      continue;
    let decoded: unknown;
    try {
      decoded = Plain.decodePlainContent(row.answer);
    } catch {
      bucket.splice(i, 1);
      --i;
      continue;
    }
    if (!isArchiveAnswer(decoded)) {
      bucket.splice(i, 1);
      --i;
      continue;
    }
    return {
      answer: decoded,
      edges: row.reads.map((read): IInputEdge => ({
        ...read,
        type: "input",
        inner: [],
        field: undefined,
      })),
    };
  }
  return undefined;
}

function isArchiveAnswer(value: unknown): value is IAnswer {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const answer = value as Readonly<Record<string, unknown>>;
  if (typeof answer.success !== "boolean" || !("value" in answer)) return false;
  if (!answer.success && !Array.isArray(answer.errors)) return false;
  if (answer.warnings !== undefined && !Array.isArray(answer.warnings))
    return false;
  return true;
}
