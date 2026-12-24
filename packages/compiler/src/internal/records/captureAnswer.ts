import type { IAnswer } from "./IAnswer";
import type { IAsked } from "./IAsked";
import type { IFrame } from "./IFrame";
import type { IRecord } from "./IRecord";
import type { IRequest } from "./IRequest";
import type { ISavedAnswer } from "./ISavedAnswer";
import { archivePlace } from "./archivePlace";
import { collectInputs } from "./collectInputs";
import { inputHolds } from "./inputHolds";

/**
 * Write an answer down for the product that is prepared, with what it rests on. A
 * refusal is made anew in each process, because it costs little and is not reused.
 */
export function captureAnswer(
  request: IRequest,
  frame: IFrame,
  asked: IAsked,
  { record, answer }: { readonly record: IRecord; readonly answer: IAnswer },
): void {
  const place: ReturnType<typeof archivePlace> = archivePlace(request.store, record.query, frame, asked);
  if (!place || !answer.success || place.archiving.found.has(place.name)) return;
  const { archiving, name } = place;
  const saved: ISavedAnswer | undefined = archiving.saved.get(name);
  if (saved?.reads.every((read) => inputHolds(frame.forest, read, request))) {
    archiving.found.set(name, saved);
    return;
  }
  archiving.fresh = true;
  // The request may drop what a record read as soon as it ends, so the list is made now.
  archiving.found.set(name, { answer, reads: collectInputs(record) });
}
