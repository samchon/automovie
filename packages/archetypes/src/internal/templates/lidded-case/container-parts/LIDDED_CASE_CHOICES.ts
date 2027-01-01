import { kindsOf } from "../authored-measures/kindsOf";
import { LIDDED_CASE_MODELS } from "../container-geometry/LIDDED_CASE_MODELS";

export const LIDDED_CASE_CHOICES = {
  model: kindsOf(LIDDED_CASE_MODELS),
} as const;
