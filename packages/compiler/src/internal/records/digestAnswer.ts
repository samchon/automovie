import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "../content";
import type { IAnswer } from "./IAnswer";
import type { IStore } from "./IStore";

/** Say in one text what a plain answer is, with its warnings and errors. */
export function digestAnswer(store: IStore, answer: IAnswer): string {
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    encode(answer, undefined, store.kept).bytes,
  );
}
