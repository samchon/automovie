import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootToeLines,
} from "@automovie/interface";

import { humanFootToeLinesOf } from "../../../internal/digit/foot-toe-lines/humanFootToeLinesOf";

/**
 * Each toe's line, from its metatarsal head to its apex.
 *
 * The apex stands where the line puts the toe's distal pad on the floor: the
 * pad's plantar skin lies {@link PAD_CLEARANCE} above the floor at
 * {@link PAD} of the line (a convention: the pad is the toe's contact), and the
 * plantar skin lies `depth (1 - dorsal share)` of the pulp's breadth under the
 * line, tapered by the span law's plantar share and raised by the distal
 * pulp's fullness there (`AutoMovieHumanFootToeTaper`,
 * `AutoMovieHumanHandWindow.PULP`), so the line's height at the apex follows from
 * the head's height and the pad's own depth. The joints on the line are
 * `AutoMovieHumanFootToeJoints`.
 */
export namespace AutoMovieHumanFootToeLines {
  /**
   * The lines of a foot's five toes.
   *
   * @param frame The foot's frame.
   * @param heads The metatarsal heads' centres, hallux first.
   */
  export function of(
    frame: IAutoMovieHumanFootFrame.IFrame,
    heads: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieHumanFootToeLines.ILine[] {
    return humanFootToeLinesOf(frame, heads);
  }
}
