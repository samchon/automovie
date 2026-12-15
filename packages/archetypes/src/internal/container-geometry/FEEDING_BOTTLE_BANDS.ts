import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeFeedingBottle } from "../../props/container/AutoMovieArchetypeFeedingBottle";
import { FEEDING_BOTTLE_STAGED_SOURCE } from "./FEEDING_BOTTLE_STAGED_SOURCE";

/** The feeding bottle's staged bands. */
export const FEEDING_BOTTLE_BANDS: Readonly<
  Record<AutoMovieArchetypeFeedingBottle.Dimension, IAutoMovieArchetypeBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    0.16,
    0.2,
    FEEDING_BOTTLE_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.15,
    0.3,
    FEEDING_BOTTLE_STAGED_SOURCE,
    true,
  ),
};
