import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { WINDOW_HANDLE } from "./WINDOW_HANDLE";

export const WINDOW_BANDS: Readonly<
  Record<
    AutoMovieArchetypeWindow.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeWindow.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  casement: { handleHeight: WINDOW_HANDLE },
  hung: {},
  sliding: { handleHeight: WINDOW_HANDLE },
};
