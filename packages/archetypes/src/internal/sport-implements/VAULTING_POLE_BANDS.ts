import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { VAULTING_POLE_RULE_SOURCE } from "../track-apparatus/VAULTING_POLE_RULE_SOURCE";

/** The band of each free vaulting pole dimension. */
export const VAULTING_POLE_BANDS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeVaultingPole.Dimension, "length">,
    IAutoMovieModelBand
  >
> = {
  diameter: AutoMovieArchetypeBand.metres(
    0.03,
    0.045,
    `${VAULTING_POLE_RULE_SOURCE}; an estimate of a fibreglass pole's outer diameter; the UCS Spirit pages read give no diameter`,
    true,
  ),
  hold: AutoMovieArchetypeBand.metres(
    0.1,
    0.3,
    "the upper hand held a little below the top, a vaulter's habit; an estimate, not read at a source",
    true,
  ),
  spacing: AutoMovieArchetypeBand.metres(
    0.45,
    0.65,
    "the hands about shoulder width apart along the pole, a vaulter's habit; an estimate, not read at a source",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1.5,
    3,
    "an estimate of a fibreglass pole of these lengths; the UCS Spirit pages read give no mass",
    true,
  ),
  rating: AutoMovieArchetypeBand.of(
    "kg",
    55 * AutoMovieArchetypeUnits.POUND,
    220 * AutoMovieArchetypeUnits.POUND,
    "UCS Spirit rates its poles from 55 to 220 lb (https://ucsspirit.com/products/ucs-spirit-vaulting-poles)",
    true,
  ),
};
