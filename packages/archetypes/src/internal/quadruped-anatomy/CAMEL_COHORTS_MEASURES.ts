import type { CamelCohortsName } from "./CamelCohortsName";
import type { ICamelCohortsMeasures } from "./ICamelCohortsMeasures";

/**
 * Diop Table II centimetre means converted once to metres; Maur3 neck girth
 * preserves the printed extra digit.
 */
export const CAMEL_COHORTS_MEASURES: Readonly<Record<CamelCohortsName, Readonly<ICamelCohortsMeasures>>> = {
  "mauritanian-adult-female": {
    withers: 1.847,
    girth: 1.978,
    body: 1.471,
    neck: 1.084,
    neckGirth: 0.656,
    head: 0.515,
    headBreadth: 0.215,
  },
  maur1: {
    withers: 1.893,
    girth: 2.008,
    body: 1.501,
    neck: 1.108,
    neckGirth: 0.663,
    head: 0.528,
    headBreadth: 0.219,
  },
  maur2: {
    withers: 1.779,
    girth: 1.884,
    body: 1.431,
    neck: 1.025,
    neckGirth: 0.658,
    head: 0.501,
    headBreadth: 0.213,
  },
  maur3: {
    withers: 1.871,
    girth: 1.947,
    body: 1.393,
    neck: 1.09,
    neckGirth: 0.6236,
    head: 0.509,
    headBreadth: 0.207,
  },
  maur4: {
    withers: 1.766,
    girth: 2.054,
    body: 1.468,
    neck: 1.066,
    neckGirth: 0.682,
    head: 0.508,
    headBreadth: 0.216,
  },
  maur5: {
    withers: 1.961,
    girth: 2.041,
    body: 1.678,
    neck: 1.179,
    neckGirth: 0.643,
    head: 0.53,
    headBreadth: 0.215,
  },
};
