import { EQUID_SEGMENTS_BREEDS } from "../equid-body/EQUID_SEGMENTS_BREEDS";
import { centimetreQuadrupedMeasures as measures } from "./centimetreQuadrupedMeasures";

/**
 * Each breed's read figures: its mean height at the
 * withers and heart girth in Brooks et al. 2010's published rows
 * (`EquidSegments.BREEDS`), in metres.
 */
export const PONY_RECIPE_MEASURES = {
  shetland: measures(EQUID_SEGMENTS_BREEDS.shetland),
  welshMountain: measures(EQUID_SEGMENTS_BREEDS.welshMountain),
  welshPony: measures(EQUID_SEGMENTS_BREEDS.welshPony),
  dartmoor: measures(EQUID_SEGMENTS_BREEDS.dartmoor),
  connemara: measures(EQUID_SEGMENTS_BREEDS.connemara),
} as const;
