import type {
  IAutoMovieConstraintError,
  IAutoMovieLayoutCheck,
  IAutoMovieResult,
} from "@automovie/interface";

import { checkLayout } from "../internal/timed-occupancy/checkLayout";

/** Check a set's layout against when its volumes are used. */
export namespace AutoMovieGeometryLayoutCheck {
  /**
   * Every pair of volumes that are in the same place while both are used, less
   * the overlaps the request allows.
   *
   * The volumes are joined in time first, as `AutoMovieGeometryTimedOccupancy.join`
   * does, so a chair beside the unused end of a door's swing, or a path walked
   * at different times, is never a block. Two frozen volumes, which the layout
   * cannot move, are counted and not reported. The result is the same for any
   * order of the items and allowances. Pixel visibility is Render's to judge.
   *
   * @param request The volumes and the allowed overlaps.
   * @returns Whether the layout passes, its blocks, how many pairs share a time
   *   (`tested`) or none (`skipped`), and how many overlaps are frozen or
   *   allowed. An item or allowance that cannot be read is told and left out,
   *   and the rest is checked.
   */
  export function check(
    request: IAutoMovieLayoutCheck.IRequest,
  ): IAutoMovieResult<
    IAutoMovieLayoutCheck.IResult,
    IAutoMovieConstraintError
  > {
    return checkLayout(request);
  }
}
