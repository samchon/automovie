import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePourVessel } from "../../props/container/AutoMovieArchetypePourVessel";
import { POUR_VESSEL_CUP } from "./POUR_VESSEL_CUP";
import { POUR_VESSEL_JUG } from "./POUR_VESSEL_JUG";
import type { PourVesselDimension } from "./PourVesselDimension";

/**
 * The size and empty mass of each vessel, bracketed by the cited makers.
 */
export const POUR_VESSEL_BANDS: Readonly<
  Record<
    AutoMovieArchetypePourVessel.Kind,
    Readonly<Record<PourVesselDimension, IAutoMovieArchetypeBand>>
  >
> = {
  cup: {
    height: AutoMovieArchetypeBand.metres(0.055, 0.055, POUR_VESSEL_CUP),
    diameter: AutoMovieArchetypeBand.metres(0.082, 0.09, POUR_VESSEL_CUP),
    mass: AutoMovieArchetypeBand.of("kg", 0.165, 0.18, POUR_VESSEL_CUP),
  },
  pitcher: {
    height: AutoMovieArchetypeBand.metres(0.17, 0.21, POUR_VESSEL_JUG),
    diameter: AutoMovieArchetypeBand.metres(0.11, 0.11, POUR_VESSEL_JUG),
    mass: AutoMovieArchetypeBand.of("kg", 0.68, 0.9, POUR_VESSEL_JUG),
  },
};
