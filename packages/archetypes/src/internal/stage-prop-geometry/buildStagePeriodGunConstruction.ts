import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import type { StagePeriodGunConstructionContact } from "./StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "./StagePeriodGunConstructionDimension";
import type { IStagePeriodGunConstructionProfile } from "./IStagePeriodGunConstructionProfile";

/**
 * Finish a silhouette at its profile's mass.
 * Parameter builder: The silhouette with its lock laid.
 * Parameter profile: The silhouette's record and proportions.
 * Returns: The inert model.
 */
export function buildStagePeriodGunConstruction<Id extends string>(
  builder: AutoMovieArchetypeBuilder<StagePeriodGunConstructionContact | Id, StagePeriodGunConstructionDimension>,
  profile: IStagePeriodGunConstructionProfile,
): AutoMovieArchetype<StagePeriodGunConstructionContact | Id, StagePeriodGunConstructionDimension> {
  return builder.build(profile.mass);
}
