import type { DEER_COHORTS_MEASURES } from "./DEER_COHORTS_MEASURES";

/*
 * Adult Boso sika body references and separately sampled sex-matched skeletons.
 *
 * Ochiai and Asada 1995, Chiba 3(2):223-232, Table 3 (printed p.225), supplies
 * male4+ and female2+ body means. Mass counts are 25 and 46; the corresponding
 * tape-trait counts are 27 and 51. Their 1997 Chiba 4(2):159-172 Tables 3/7
 * instead measure skulls/limbs of ages5+: male skull n25, female skull n60,
 * male limbs n6 and female limbs n7. These are sex-matched controls, not paired
 * individuals or identical age cutoffs. No juvenile model or hard population
 * range is inferred from those grouped observations.
 */
/** The two source-supported adult body references. */
export type DeerCohortsName = keyof typeof DEER_COHORTS_MEASURES;
