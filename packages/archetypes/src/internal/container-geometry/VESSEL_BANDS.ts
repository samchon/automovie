import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeVessel } from "../../props/container/AutoMovieArchetypeVessel";
import { VESSEL_POT_SOURCE } from "./VESSEL_POT_SOURCE";
import { VESSEL_SAUCEPAN_SOURCE } from "./VESSEL_SAUCEPAN_SOURCE";
import { VESSEL_UNREAD_SOURCE } from "./VESSEL_UNREAD_SOURCE";
import { VESSEL_VASE_SOURCE } from "./VESSEL_VASE_SOURCE";

export const VESSEL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeVessel.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeVessel.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  bowl: {},
  ashtray: {},
  saucepan: {
    diameter: AutoMovieArchetypeBand.metres(0.17, 0.17, VESSEL_SAUCEPAN_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.1, 0.1, VESSEL_SAUCEPAN_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.8, 1.4, VESSEL_UNREAD_SOURCE, true),
  },
  stockpot: {
    diameter: AutoMovieArchetypeBand.metres(
      9 * AutoMovieArchetypeUnits.INCH,
      9 * AutoMovieArchetypeUnits.INCH,
      VESSEL_POT_SOURCE,
    ),
    height: AutoMovieArchetypeBand.metres(
      6 * AutoMovieArchetypeUnits.INCH,
      6 * AutoMovieArchetypeUnits.INCH,
      VESSEL_POT_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 1.8, 3, VESSEL_UNREAD_SOURCE, true),
  },
  vase: {
    diameter: AutoMovieArchetypeBand.metres(
      0.115,
      0.16,
      VESSEL_VASE_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(0.3, 0.3, VESSEL_VASE_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.35,
      1.35,
      `${VESSEL_VASE_SOURCE}; the packed weight, which the vase alone is lighter than by an amount no page gives`,
      true,
    ),
  },
};
