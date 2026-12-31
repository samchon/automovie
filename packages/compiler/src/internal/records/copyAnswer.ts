import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";
import type { IStore } from "./IStore";
import { lendAnswer } from "./lendAnswer";

/** Charge new backing stores until the caller takes the answer. Nested queries and exclusive transfers bypass this copy. */
export function copyAnswer(store: IStore, answer: IAnswer, spine: ReadonlySet<object> | null): IAnswer {
  const trial = store.activeTrial;
  return spine || trial
    ? lendAnswer(answer, spine, trial)
    : AutoMovieGeometryPlainContentOperations.copyPlainContent(answer);
}
