import type { IStagePeriodGunConstructionProfile } from "./IStagePeriodGunConstructionProfile";

/**
 * A German matchlock gun of the late 16th century.
 *
 * Its mass, its barrel's radius and its length of pull are authored.
 *
 * @reference Detroit Institute of Arts 53.220, Matchlock Gun,
 *   https://dia.org/collection/matchlock-gun/31695: the overall 14.2 x 7.1 x 114
 *   cm and the barrel's 81.1 cm.
 */
export const STAGE_MATCHLOCK_PROFILE: Readonly<IStagePeriodGunConstructionProfile> = {
  name: "stage matchlock",
  record:
    "DIA 53.220: overall 114 cm, barrel 81.1 cm, depth 14.2 cm and width 7.1 cm read; mass, barrel radius and pull authored",
  overall: 1.14,
  barrel: 0.811,
  depth: 0.142,
  width: 0.071,
  radius: 0.013,
  pull: 0.34,
  mass: 4.5,
};
