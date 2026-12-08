import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * The mass band shared by every event: an estimate of a painted or metal
 * marking.
 */
export const THROWING_CIRCLE_MASS: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "kg",
  5,
  20,
  "an estimate of the marking alone",
  true,
);
