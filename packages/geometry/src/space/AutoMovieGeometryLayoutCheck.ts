import type { IAutoMovieLayoutCheck } from "@automovie/interface";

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
   * @returns Whether the layout passes, its blocks, and the work counted.
   * @throws {Error} When an id repeats, an interval is not finite and ordered,
   *   a box is not finite with `min` ≤ `max`, or an allowance names an unknown
   *   item or one item twice.
   */
  export function check(
    request: IAutoMovieLayoutCheck.IRequest,
  ): IAutoMovieLayoutCheck.IResult {
    return checkLayout(request);
  }
}
