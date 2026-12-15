import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeKayakPaddle } from "../../vehicles/water/AutoMovieArchetypeKayakPaddle";
import { KAYAK_PADDLE_SOURCE } from "./KAYAK_PADDLE_SOURCE";

/** Adjustable straight-shaft length and fixed reference blade size and mass. */
export const KAYAK_PADDLE_BANDS: Readonly<
  Record<AutoMovieArchetypeKayakPaddle.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(2.2, 2.6, KAYAK_PADDLE_SOURCE),
  bladeLength: AutoMovieArchetypeBand.metres(0.49, 0.49, KAYAK_PADDLE_SOURCE),
  bladeWidth: AutoMovieArchetypeBand.metres(0.156, 0.156, KAYAK_PADDLE_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 1.042, 1.042, KAYAK_PADDLE_SOURCE),
};
