import type { IAutoMovieSurfaceDetail } from "@automovie/interface";

import { planSurfaceDetail } from "../internal/surface-detail/planSurfaceDetail";

/** How finely each surface is drawn for the camera that shows it. */
export namespace AutoMovieFilmSurfaceDetailOperations {
  /**
   * Choose the level of every surface for one frame.
   *
   * The plan depends on its arguments alone, so a take planned twice, or from a cut on,
   * gets the same levels. Call it with no previous state after a cut: every surface then
   * takes its level at once.
   */
  export function plan(
    settings: IAutoMovieSurfaceDetail,
    props: IAutoMovieSurfaceDetail.IProps,
  ): IAutoMovieSurfaceDetail.IPlan {
    return planSurfaceDetail(settings, props);
  }
}
