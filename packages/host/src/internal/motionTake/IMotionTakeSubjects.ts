import type {
  IAutoMovieFilmView,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** What `automovie motion-take open` states about the saved second. */
export interface IMotionTakeSubjects {
  /** Each subject's world placement in metres, and its joints when it has any. */
  readonly subjects: Readonly<
    Record<
      string,
      Pick<IAutoMoviePerformanceReader.ISubject, "root"> & {
        readonly pose:
          | NonNullable<IAutoMoviePerformanceReader.ISubject["motion"]>["pose"]
          | null;
      }
    >
  >;

  /** World position and velocity of each prop in free flight. */
  readonly flights: Readonly<
    Record<string, IAutoMoviePerformanceReader.IFlight["state"]>
  >;

  /** The placed camera, or the findings that refuse it. */
  readonly camera:
    | Pick<IAutoMovieFilmView, "camera" | "projection">
    | {
        readonly errors: Extract<
          ReturnType<IAutoMovieProductionReader["layerCamera"]>,
          { success: false }
        >["errors"];
      };
}
