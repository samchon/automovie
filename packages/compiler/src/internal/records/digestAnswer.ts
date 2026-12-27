import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";

import type { IAnswer } from "./IAnswer";
import type { IStore } from "./IStore";

/** Say in one text what a plain answer is, with its warnings and errors. */
export function digestAnswer(store: IStore, answer: IAnswer): string {
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    Plain.encodePlainContent(answer, undefined, store.kept).bytes,
  );
}
