import type { IAutoMovieInstantReference } from "@automovie/interface";

import { PASSAGE } from "../statement/PASSAGE";
import { sharedMoment } from "../statement/sharedMoment";

/** The passage already names the start. Only a separate standing cue needs a binding. */
export function standingAt(
  _from: IAutoMovieInstantReference,
  stood?: IAutoMovieInstantReference,
): IAutoMovieInstantReference {
  return stood === undefined ? PASSAGE.at("begin") : sharedMoment("@Passage/stood", stood);
}
