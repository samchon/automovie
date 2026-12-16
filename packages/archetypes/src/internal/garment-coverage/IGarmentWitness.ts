import type { GarmentWitnessFailure } from "./GarmentWitnessFailure";

/** Failed visibility sample at the centroid of one skin triangle. */
export interface IGarmentWitness {
  /** Skin triangle. */
  triangle: number;

  type: GarmentWitnessFailure;

  /** Distance to the first surface in metres, or null without one. */
  distance: number | null;
}
