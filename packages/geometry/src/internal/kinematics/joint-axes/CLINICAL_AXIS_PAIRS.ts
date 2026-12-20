import type { ClinicalAxisName } from "./ClinicalAxisName";

/*
 * The axis pairs whose orthogonality is checked, reported on the second.
 */
export const CLINICAL_AXIS_PAIRS: readonly (readonly [
  ClinicalAxisName,
  ClinicalAxisName,
])[] = [
  ["flexion", "abduction"],
  ["flexion", "twist"],
  ["abduction", "twist"],
];
