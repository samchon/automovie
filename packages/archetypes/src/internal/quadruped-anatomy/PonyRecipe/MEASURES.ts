import type { AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypePony } from "../../../animals/AutoMovieArchetypePony";
import * as EquineSegments from "../../equine-body-placement/EquineSegments";

import { ponyRecipeMeasures as measures } from "./ponyRecipeMeasures";

/**
 * Each breed's read figures, the default first: its mean height at the
 * withers and heart girth in Brooks et al. 2010's published rows
 * (`EquineSegments.BREEDS`), in metres.
 */
export const MEASURES: Readonly<
  Record<
    AutoMovieArchetypePony.Breed,
    Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>
  >
> = {
  shetland: measures(EquineSegments.BREEDS.shetland),
  welshMountain: measures(EquineSegments.BREEDS.welshMountain),
  welshPony: measures(EquineSegments.BREEDS.welshPony),
  dartmoor: measures(EquineSegments.BREEDS.dartmoor),
  connemara: measures(EquineSegments.BREEDS.connemara),
};
