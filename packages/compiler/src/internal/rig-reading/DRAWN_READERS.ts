import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IDrawnReader } from "./IDrawnReader";
import { readModelDrawn } from "./readModelDrawn";

/** Drawn-offset readers for declaration kinds that produce drawn link parts. */
export const DRAWN_READERS: {
  readonly [Target in IAutoMovieDeclaration["type"]]?: IDrawnReader<Target>;
} = {
  model: readModelDrawn,
  "supplied-model": readModelDrawn,
};
