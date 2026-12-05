import "@automovie/engine";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";
import { StickBuildData } from "./StickBuildData";

/**
 * The bands for each stick profile.
 */
export const STICK_BUILD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeStick.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  iceHockey: {
    length: AutoMovieArchetypeBand.metres(
      1.63,
      1.63,
      `${StickBuildData.IIHF}; the model takes the limit`,
    ),
    head: AutoMovieArchetypeBand.metres(0.05, 0.076, StickBuildData.IIHF),
    reach: AutoMovieArchetypeBand.metres(
      0.32,
      0.32,
      `${StickBuildData.IIHF}; the model takes the limit`,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.03,
      0.03,
      `${StickBuildData.IIHF}; the model takes the limit`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.025,
      0.025,
      `${StickBuildData.IIHF}; the model takes the limit`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.4,
      0.6,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  fieldHockey: {
    length: AutoMovieArchetypeBand.metres(
      1.05,
      1.05,
      `${StickBuildData.FIH}; the model takes the limit`,
    ),
    head: AutoMovieArchetypeBand.metres(0.1, 0.1, StickBuildData.FIH),
    width: AutoMovieArchetypeBand.metres(
      0.051,
      0.051,
      `${StickBuildData.FIH}; the model takes the ring`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.5,
      0.737,
      `${StickBuildData.FIH}: at most 737 g; the lower end is ${AutoMovieArchetypeBand.TYPICAL_MASS}`,
      true,
    ),
  },
  lacrosse: {
    length: AutoMovieArchetypeBand.metres(0.9, 1.1, StickBuildData.SIXES),
    head: AutoMovieArchetypeBand.metres(0.254, 0.254, StickBuildData.SIXES),
    width: AutoMovieArchetypeBand.metres(0.15, 0.15, StickBuildData.SIXES),
    depth: AutoMovieArchetypeBand.metres(
      0.025,
      0.03,
      "Coarse shaft diameter for grip placement",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.28,
      0.45,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  cricketBat: {
    length: AutoMovieArchetypeBand.metres(
      0.9652,
      0.9652,
      `${StickBuildData.MCC}; the model takes the limit`,
    ),
    head: AutoMovieArchetypeBand.metres(
      0.9652 * 0.48,
      0.9652 * 0.48,
      `${StickBuildData.MCC}: the blade the length less the handle's greatest 52%`,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.108,
      0.108,
      `${StickBuildData.MCC}; the model takes the limit`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.067,
      0.067,
      `${StickBuildData.MCC}; the model takes the limit`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.1,
      1.4,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
