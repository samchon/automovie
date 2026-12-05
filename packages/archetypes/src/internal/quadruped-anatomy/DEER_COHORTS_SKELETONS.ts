import type { DeerCohortsName } from "./DeerCohortsName";
import type { IDeerCohortsSkeleton } from "./IDeerCohortsSkeleton";

/**
 * 1997 Table3 skull and Table7 limb millimetre means converted to metres.
 */
export const DEER_COHORTS_SKELETONS: Readonly<Record<DeerCohortsName, Readonly<IDeerCohortsSkeleton>>> = {
  "boso-adult-male": {
    fore: [0.1995, 0.198, 0.1873],
    hind: [0.2396, 0.278, 0.2143],
    head: 0.2669,
    headWidth: 0.1219,
  },
  "boso-adult-female": {
    fore: [0.1749, 0.1773, 0.1725],
    hind: [0.2141, 0.2424, 0.1981],
    head: 0.2441,
    headWidth: 0.1037,
  },
};
