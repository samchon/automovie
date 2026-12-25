import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { HANDHOLD_SHARED } from "./HANDHOLD_SHARED";

/** The band of each free dimension, by kind. */
export const HANDHOLD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHandhold.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeHandhold.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  pole: HANDHOLD_SHARED,
  strap: HANDHOLD_SHARED,
};
