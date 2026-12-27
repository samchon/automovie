import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawKind } from "./HandToolDrawKind";

/** Only measurements with an evidenced draw belong in the band table. */
export type HandToolDrawBands = Readonly<Record<
  HandToolDrawKind,
  Readonly<Partial<Record<HandToolDrawDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>
>>;
