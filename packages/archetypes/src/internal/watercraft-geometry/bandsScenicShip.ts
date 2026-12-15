import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeScenicShip } from "../../vehicles/water/AutoMovieArchetypeScenicShip";
import type { IScenicShipProfile } from "./IScenicShipProfile";

/**
 * Size intervals for scenery staging. The cited vessel establishes the
 * reference silhouette and the interval describes the fictional set.
 */
export function bandsScenicShip(
  profile: IScenicShipProfile,
): Record<AutoMovieArchetypeScenicShip.Dimension, IAutoMovieArchetypeBand> {
  const [length, beam, draft, freeboard, mass]: (typeof profile)["dimensions"] =
    profile.dimensions;
  return {
    length: AutoMovieArchetypeBand.metres(
      length * 0.9,
      length * 1.1,
      profile.source,
      true,
    ),
    beam: AutoMovieArchetypeBand.metres(
      beam * 0.94,
      beam * 1.06,
      profile.source,
      true,
    ),
    draft: AutoMovieArchetypeBand.metres(
      draft * 0.9,
      draft * 1.1,
      profile.source,
      true,
    ),
    freeboard: AutoMovieArchetypeBand.metres(
      freeboard * 0.9,
      freeboard * 1.1,
      profile.source,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      mass * 0.75,
      mass * 1.25,
      profile.source,
      true,
    ),
  };
}
