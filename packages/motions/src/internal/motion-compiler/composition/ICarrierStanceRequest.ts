import type { IAutoMovieMotionHumanStep } from "@automovie/interface";

/** Bind a live carrier only after its entry and clock have been admitted. */
export interface ICarrierStanceRequest {
  /** A previously checked pair of feet on the same moving carrier. */
  ride: { on: string; sway?: number };

  /** Board or leave the staged supports across the three transfer cuts. */
  board: Omit<IAutoMovieMotionHumanStep.IBoard<string>, "phases">;
}
