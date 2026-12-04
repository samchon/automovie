import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  IHumanPosturePreparationPlaced,
} from "../../posture/internal/IHumanPosturePreparationPlaced";

/*
 * Native jump flight shape reader.
 */

/*
 * Read the achieved shape at the requested ballistic centre.
 */
export interface IPrepareJumpFlightReader {
  /*
   * The flight's ratio and the world COM.
   */
  (ratio: number, centre: IAutoMovieVector3): IHumanPosturePreparationPlaced;
}
