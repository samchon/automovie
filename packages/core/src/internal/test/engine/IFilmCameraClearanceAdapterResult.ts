import type { IAutoMovieViolationCollector } from "@automovie/interface";

import type { AutoMovieCoreCameraClearance } from "../../../index";


/** The original clearance reports and addressed diagnostic collector. */
export interface IFilmCameraClearanceAdapterResult {
  /** Reports returned by the original compiler. */
  reports: ReturnType<typeof AutoMovieCoreCameraClearance.compileCameraClearanceReports>;

  /** The same collector provided to that compiler. */
  out: IAutoMovieViolationCollector;
}
