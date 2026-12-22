import type { IAutoMovieGarmentDetail } from "@automovie/interface";

import { planGarmentDetail } from "../internal/garment-detail/planGarmentDetail";

/** How finely each actor's cloth is moved for the camera that shows it. */
export namespace AutoMovieFilmGarmentDetailOperations {
  /**
   * Bind the levels of the actors' cloth and return the plan of one frame.
   *
   * The plan depends on its arguments alone, so a take planned twice, or from a cut on,
   * gets the same levels. Call it with no previous state after a cut: every actor then
   * takes its level at once, and a priority actor stays full before and after it.
   */
  export function prepare(
    settings: IAutoMovieGarmentDetail,
  ): (props: IAutoMovieGarmentDetail.IProps) => IAutoMovieGarmentDetail.IPlan {
    return (props) => planGarmentDetail(settings, props);
  }
}
