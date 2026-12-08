import type { IAutoMovieViolationCollector } from "@automovie/interface";

import type { AutoMovieEngineCameraClearance } from "../../../index";


/** The original clearance reports and addressed diagnostic collector. */
export interface IFilmCameraClearanceAdapterResult {
  /** Reports returned by the original compiler. */
  reports: ReturnType<typeof AutoMovieEngineCameraClearance.compileCameraClearanceReports>;

  /** The same collector provided to that compiler. */
  out: IAutoMovieViolationCollector;
}
