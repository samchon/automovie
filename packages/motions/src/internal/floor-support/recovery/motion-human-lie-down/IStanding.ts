import type { IAutoMovieVector3 } from "@automovie/interface";

import type { LieDownPinsPins } from "../LieDownPinsPins";
import type { prepareLieDownPelvis } from "../prepareLieDownPelvis";
import type { prepareLieDownShift } from "../prepareLieDownShift";

/**
 * What a standing entry's feet keep through the first stage.
 */
export interface IStanding {
  /**
   * The pelvis's place of a posture and its feet's bones.
   */
  pelvis: ReturnType<typeof prepareLieDownPelvis>;

  /**
   * The pelvis where the first stage lands.
   */
  landed: IAutoMovieVector3;

  /**
   * The root's shift of a pelvis.
   */
  shift: ReturnType<typeof prepareLieDownShift>;

  /**
   * The entry's root height over its rest.
   */
  offset: number;

  /**
   * The feet's pins.
   */
  plants: LieDownPinsPins;
}
