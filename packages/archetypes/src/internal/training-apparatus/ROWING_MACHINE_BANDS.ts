import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRowingMachine } from "../../gym/AutoMovieArchetypeRowingMachine";
import { ROWING_MACHINE_CONCEPT2_SOURCE } from "./ROWING_MACHINE_CONCEPT2_SOURCE";

/** The band of each rowing machine dimension the legs do not give. */
export const ROWING_MACHINE_BANDS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeRowingMachine.Dimension, "seatHeight" | "mass">,
    IAutoMovieArchetypeBand
  >
> = {
  length: AutoMovieArchetypeBand.metres(
    96 * AutoMovieArchetypeUnits.INCH,
    96 * AutoMovieArchetypeUnits.INCH,
    `${ROWING_MACHINE_CONCEPT2_SOURCE}: 96 in long`,
  ),
  width: AutoMovieArchetypeBand.metres(
    24 * AutoMovieArchetypeUnits.INCH,
    24 * AutoMovieArchetypeUnits.INCH,
    `${ROWING_MACHINE_CONCEPT2_SOURCE}: 2 ft wide`,
  ),
  handleWidth: AutoMovieArchetypeBand.metres(
    0.45,
    0.55,
    "Concept2's page read gives no handle width",
    true,
  ),
};
