import type {
  IAutoMovieHumanFootConnection,
  IAutoMovieHumanToeVertical,
} from "@automovie/interface";

import { humanToeVerticalCreate } from "../../../internal/digit/toe-vertical/humanToeVerticalCreate";

/**
 * A toe's origin and plantar edge as one same-clock linear source combination.
 */
export namespace AutoMovieHumanToeVertical {
  /**
   * Author root contact and retained distal depth together; unavailable parent jets are not invented.
   */
  export function create(
    stations: readonly number[],
    root: IAutoMovieHumanFootConnection.IChord,
    hidden: IAutoMovieHumanFootConnection.IChord,
    distal: number,
  ): IAutoMovieHumanToeVertical.ISource {
    return humanToeVerticalCreate(stations, root, hidden, distal);
  }
}
