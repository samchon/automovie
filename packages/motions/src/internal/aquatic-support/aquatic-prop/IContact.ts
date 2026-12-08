import type {
  IAutoMovieAffordance,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ContactWorld } from "./ContactWorld";

/**
 * One named affordance and its frame in world space.
 */
export interface IContact {
  /**
   * The named contact in the provider's current model frame.
   */
  affordance: IAutoMovieAffordance;
  /**
   * The same contact placed in world metres and its current world rotation.
   */
  world: Pick<IAutoMovieTransform, ContactWorld>;
}
