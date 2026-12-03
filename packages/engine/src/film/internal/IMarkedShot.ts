import { IAutoMovieShot } from "@automovie/interface";

/** The duration and editorial markers of one shot. */
export interface IMarkedShot {
  /** Source shot whose duration and markers are projected. */
  shot: Pick<IAutoMovieShot, "duration" | "editorialMarkers">;
}
