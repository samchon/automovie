import type { AutoMovieArchetypeLoadingTower } from "../../architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { LOADING_TOWER_OAK_AND_IRON } from "../building-access/LOADING_TOWER_OAK_AND_IRON";

/** Scene blockout bands, chosen for actor staging and silhouette. */
export const LOADING_TOWER_BANDS: Readonly<Record<AutoMovieArchetypeLoadingTower.Dimension, IAutoMovieArchetypeBand>> = {
  width: AutoMovieArchetypeBand.of(
    "m",
    1.8,
    2.6,
    `Fictional scene footprint. Finish reference: ${LOADING_TOWER_OAK_AND_IRON}`,
    true,
  ),
  depth: AutoMovieArchetypeBand.of(
    "m",
    1.9,
    2.7,
    "Fictional scene footprint",
    true,
  ),
  platformHeight: AutoMovieArchetypeBand.of(
    "m",
    2.3,
    3.1,
    "Fictional upper staging level",
    true,
  ),
  gangwayDepth: AutoMovieArchetypeBand.of(
    "m",
    0.7,
    1.2,
    "Fictional gangway staging area",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    160,
    240,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
