import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/** Only evidenced ranges are eligible for seeded draws. */
export type LongImplementDrawBands = Readonly<Record<
  LongImplementDrawKind,
  Readonly<Partial<Record<LongImplementDrawDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>
>>;
