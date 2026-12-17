import type { ITrouserWearStation } from "./ITrouserWearStation";

/** Coordinates of a physical point in the pelvis and leg sections. */
export interface ITrouserStation extends ITrouserWearStation {
  readonly seatX: number;
  readonly seatZ: number;
  readonly legX: number;
  readonly legZ: number;
}
