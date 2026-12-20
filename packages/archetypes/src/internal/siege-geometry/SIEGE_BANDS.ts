import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_BEAM } from "./SIEGE_BEAM";
import { SIEGE_SAIMRE_SOURCE } from "./SIEGE_SAIMRE_SOURCE";
import { SIEGE_TARVER_SOURCE } from "./SIEGE_TARVER_SOURCE";

/** The cited band of each dimension of a siege engine, by kind. */
export const SIEGE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSiegeEngine.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeSiegeEngine.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  trebuchet: {
    armLength: AutoMovieArchetypeBand.metres(
      5.85,
      5.85,
      `${SIEGE_SAIMRE_SOURCE}: the long arm 5.85 m`,
    ),
    shortArm: AutoMovieArchetypeBand.metres(
      1.2,
      1.2,
      `${SIEGE_SAIMRE_SOURCE}: the short arm 1.2 m`,
    ),
    axleHeight: AutoMovieArchetypeBand.metres(
      3.15,
      3.15,
      `${SIEGE_SAIMRE_SOURCE}: axle height 3.15 m`,
    ),
    counterweight: AutoMovieArchetypeBand.of(
      "kg",
      2000,
      4000,
      `${SIEGE_SAIMRE_SOURCE}: 2000 kg tested, 4000 kg rated`,
    ),
    projectile: AutoMovieArchetypeBand.of(
      "kg",
      15,
      15,
      `${SIEGE_SAIMRE_SOURCE}: 15 kg cast cement, thrown 168 m`,
    ),
    cocked: AutoMovieArchetypeBand.of(
      "degrees",
      32,
      32,
      `${SIEGE_SAIMRE_SOURCE}: the beam's initial angle to the horizon, 32 degrees`,
    ),
  },
  mangonel: {
    armLength: AutoMovieArchetypeBand.metres(
      (SIEGE_BEAM * 6) / 7,
      (SIEGE_BEAM * 6) / 7,
      `${SIEGE_TARVER_SOURCE}: the beam 16 ft at al-Tarsusi's six to one, its long arm six sevenths of it`,
    ),
    shortArm: AutoMovieArchetypeBand.metres(
      SIEGE_BEAM / 7,
      SIEGE_BEAM / 7,
      `${SIEGE_TARVER_SOURCE}: the short arm one seventh of the 16 ft beam`,
    ),
    axleHeight: AutoMovieArchetypeBand.metres(
      12 * AutoMovieArchetypeUnits.FOOT,
      12 * AutoMovieArchetypeUnits.FOOT,
      `${SIEGE_TARVER_SOURCE}: the uprights 12 ft high`,
    ),
    projectile: AutoMovieArchetypeBand.of(
      "kg",
      2.5,
      2.5,
      `${SIEGE_TARVER_SOURCE}: stones of around 2.5 kg, thrown 100 m on average`,
    ),
  },
};
