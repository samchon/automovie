import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRock } from "../../nature/AutoMovieArchetypeRock";
import { ROCK_GRAVITY } from "./ROCK_GRAVITY";
import { ROCK_WENTWORTH } from "./ROCK_WENTWORTH";

/** The band of each free dimension, by kind. */
export const ROCK_BANDS: Readonly<
  Record<AutoMovieArchetypeRock.Kind, Readonly<Record<AutoMovieArchetypeRock.Dimension, IAutoMovieArchetypeBand>>>
> = {
  cobble: {
    diameter: AutoMovieArchetypeBand.metres(0.064, 0.256, ROCK_WENTWORTH),
    gravity: ROCK_GRAVITY,
  },
  boulder: {
    diameter: AutoMovieArchetypeBand.metres(0.256, 1.024, ROCK_WENTWORTH),
    gravity: ROCK_GRAVITY,
  },
};
