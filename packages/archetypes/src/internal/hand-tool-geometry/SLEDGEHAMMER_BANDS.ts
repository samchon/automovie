import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSledgehammer } from "../../props/equipment/AutoMovieArchetypeSledgehammer";
import { SLEDGEHAMMER_STAGED_SOURCE } from "./SLEDGEHAMMER_STAGED_SOURCE";

/** The sledgehammer's staged bands. */
export const SLEDGEHAMMER_BANDS: Readonly<
  Record<AutoMovieArchetypeSledgehammer.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.8,
    0.95,
    SLEDGEHAMMER_STAGED_SOURCE,
    true,
  ),
  head: AutoMovieArchetypeBand.metres(
    0.16,
    0.22,
    SLEDGEHAMMER_STAGED_SOURCE,
    true,
  ),
  headMass: AutoMovieArchetypeBand.of(
    "kg",
    2.5,
    4.5,
    SLEDGEHAMMER_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    3.5,
    5.5,
    SLEDGEHAMMER_STAGED_SOURCE,
    true,
  ),
};
