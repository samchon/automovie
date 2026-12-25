import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { KAYAK_PADDLE_SOURCE } from "./KAYAK_PADDLE_SOURCE";

/** The read paddle's length, which its maker sells in a range, and its blade and mass. */
export const KAYAK_PADDLE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeKayakPaddle.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  length: AutoMovieArchetypeBand.metres(2.2, 2.6, KAYAK_PADDLE_SOURCE),
  bladeLength: AutoMovieArchetypeBand.value("m", 0.49, KAYAK_PADDLE_SOURCE),
  bladeWidth: AutoMovieArchetypeBand.value("m", 0.156, KAYAK_PADDLE_SOURCE),
  mass: AutoMovieArchetypeBand.value("kg", 1.042, KAYAK_PADDLE_SOURCE),
};
