import type { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";

/*
 * Whole dromedary reference means from one measured Mauritanian sample.
 *
 * Diop et al. 2020, REMVT 73:247-254, doi:10.19182/remvt.31948, Table II,
 * printed p.250, reports five automatically classified groups of 131 adult
 * females. Their individual group counts, masses and within-group ranges are
 * not supplied. The pooled reference is the separate overall mean. Uniform
 * selection of these five prototypes is an authored catalogue policy, not a
 * measured morphotype frequency or continuous population distribution.
 */
/** The overall point and the five source-defined adult-female morphotypes. */
export type CamelCohortsName = keyof typeof CAMEL_COHORTS_MEASURES;
