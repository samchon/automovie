import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFormationDressingRatios } from "./IFormationDressingRatios";

/**
 * A member's place in the frame of its population, or null where the layout has
 * no place for the slot.
 */
export type PopulationPointReader = (
  slot: number,
  ratios?: IFormationDressingRatios,
) => IAutoMovieVector3 | null;
