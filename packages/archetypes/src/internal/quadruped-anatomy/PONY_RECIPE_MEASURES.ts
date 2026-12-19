import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypePony } from "../../models/animals/equine/AutoMovieArchetypePony";
import { EQUINE_SEGMENTS_BREEDS } from "../equine-body-placement/EQUINE_SEGMENTS_BREEDS";
import { centimetreQuadrupedMeasures as measures } from "./centimetreQuadrupedMeasures";

/**
 * Each breed's read figures, the default first: its mean height at the
 * withers and heart girth in Brooks et al. 2010's published rows
 * (`EquineSegments.BREEDS`), in metres.
 */
export const PONY_RECIPE_MEASURES: Readonly<
  Record<
    AutoMovieArchetypePony.Breed,
    Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>
  >
> = {
  shetland: measures(EQUINE_SEGMENTS_BREEDS.shetland),
  welshMountain: measures(EQUINE_SEGMENTS_BREEDS.welshMountain),
  welshPony: measures(EQUINE_SEGMENTS_BREEDS.welshPony),
  dartmoor: measures(EQUINE_SEGMENTS_BREEDS.dartmoor),
  connemara: measures(EQUINE_SEGMENTS_BREEDS.connemara),
};
