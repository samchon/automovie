import { kindsOf } from "../authored-measures/kindsOf";
import type { DeerCohortsName } from "../quadruped-anatomy/DeerCohortsName";
import { DEER_COHORTS_MEASURES } from "../quadruped-anatomy/DEER_COHORTS_MEASURES";

export const DEER_CHOICES = {
  cohort: kindsOf<DeerCohortsName>(DEER_COHORTS_MEASURES),
} as const;
