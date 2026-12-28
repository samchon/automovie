import type { AutoMovieCompilerPresentation } from "@automovie/compiler";
import type {
  IAutoMovieFilmView,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** What `automovie motion-take open` states about the saved second. */
export interface IMotionTakeSubjects {
  /** Each body of the scene, or `null` for one that does not exist at the second. */
  readonly bodies: Readonly<
    Record<string, AutoMovieCompilerPresentation.IBody | null>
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
