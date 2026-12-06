import { IAutoMovieSubjectChange, IAutoMovieSubjectDescription } from "@automovie/interface";
import { fanoutOf } from "./fanoutOf";
import type { IRevision } from "./IRevision";

export function changeOf(
  previous: IAutoMovieSubjectDescription | null,
  next: IAutoMovieSubjectDescription | null,
  before: IRevision,
  after: IRevision,
): IAutoMovieSubjectChange {
  const description: IAutoMovieSubjectDescription = (next ?? previous)!;
  return {
    id: description.id,
    kind: description.kind,
    before: previous,
    after: next,
    fanout: fanoutOf(description, previous, next, before, after),
  };
}
