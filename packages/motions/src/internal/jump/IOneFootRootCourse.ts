import type { IAutoMovieVector3 } from "@automovie/interface";

/** The root's course through a one-foot support. */
export interface IOneFootRootCourse {
  bottom: number;
  position(t: number): IAutoMovieVector3;
  rock(t: number): number;
}
