import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTransitionRack } from "../../sport/equipment/AutoMovieArchetypeTransitionRack";
import { TRANSITION_RACK_STAGED_SOURCE } from "../track-apparatus/TRANSITION_RACK_STAGED_SOURCE";

/** The transition rack's staged bands. */
export const TRANSITION_RACK_BANDS: Readonly<
  Record<AutoMovieArchetypeTransitionRack.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    1.5,
    3,
    TRANSITION_RACK_STAGED_SOURCE,
    true,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.8,
    1.3,
    TRANSITION_RACK_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    15,
    30,
    TRANSITION_RACK_STAGED_SOURCE,
    true,
  ),
};
