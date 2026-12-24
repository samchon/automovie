import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IFrame } from "./IFrame";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { ISavedAnswer } from "./ISavedAnswer";
import { archivePlace } from "./archivePlace";
import { inputHolds } from "./inputHolds";
import { keepAnswer } from "./keepAnswer";
import { workOf } from "./workOf";

/**
 * Put the answer of an earlier process into a record in place of a run. Undefined when
 * none was saved, or when something that it read is another one today.
 */
export function restoreAnswer(
  request: IRequest,
  record: IRecord,
  frame: IFrame,
  asked: IAsked,
): IAnswer | undefined {
  const { store }: IRequest = request;
  const place: ReturnType<typeof archivePlace> = archivePlace(store, record.query, frame, asked);
  if (!place) return undefined;
  const { archiving, name } = place;
  const saved: ISavedAnswer | undefined = archiving.saved.get(name);
  if (!saved?.reads.every((read) => inputHolds(frame.forest, read, request))) return undefined;
  archiving.found.set(name, saved);
  const answer: IAnswer = keepAnswer(request, record, frame, {
    answer: saved.answer, input: { version: asked.version, key: asked.own() },
    edges: saved.reads.map((read) => ({ ...read, type: "input", inner: [], field: undefined })),
  });
  store.observe?.(workOf(record, "reuse", frame.forest.revision));
  return answer;
}
