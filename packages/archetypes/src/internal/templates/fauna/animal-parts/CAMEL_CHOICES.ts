import { kindsOf } from "../authored-measures/kindsOf";
import type { CamelCohortsName } from "../quadruped-anatomy/CamelCohortsName";
import { CAMEL_COHORTS_MEASURES } from "../quadruped-anatomy/CAMEL_COHORTS_MEASURES";

export const CAMEL_CHOICES = {
  cohort: kindsOf<CamelCohortsName>(CAMEL_COHORTS_MEASURES),
} as const;
