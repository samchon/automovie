import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBalanceBeam } from "../../gym/AutoMovieArchetypeBalanceBeam";
import { BALANCE_BEAM_NORMS_SOURCE } from "./BALANCE_BEAM_NORMS_SOURCE";

/** The balance beam's competition tolerances and a provisional mass for the coarse model. */
export const BALANCE_BEAM_BANDS: Readonly<
  Record<AutoMovieArchetypeBalanceBeam.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(4.99, 5.01, BALANCE_BEAM_NORMS_SOURCE),
  height: AutoMovieArchetypeBand.metres(1.24, 1.26, BALANCE_BEAM_NORMS_SOURCE),
  width: AutoMovieArchetypeBand.metres(0.095, 0.105, BALANCE_BEAM_NORMS_SOURCE),
  sectionWidth: AutoMovieArchetypeBand.metres(
    0.125,
    0.135,
    BALANCE_BEAM_NORMS_SOURCE,
  ),
  sectionDepth: AutoMovieArchetypeBand.metres(
    0.155,
    0.165,
    BALANCE_BEAM_NORMS_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    75,
    95,
    "Provisional model mass. SPIETH Soft Touch lists a 96 kg shipping weight (https://www.spieth-gymnastics.com/balance-beam-soft-touch/1414210).",
    true,
  ),
};
