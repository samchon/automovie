import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureStorage,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";

/** Input for capturing one subject through the CLI capture host. */
export interface IAutoMovieCliCaptureHostInput {
  /** The request, as `parseCapturePlanRequest` read it. */
  request: IAutoMovieCapturePlanRequest;

  /** Data the subject module reads, as JSON, or null. */
  props: unknown;

  /**
   * Path relative to the production or absolute. Defaults to
   * `media/capture/<subject>`.
   */
  out?: string;

  /** Admit the absolute output folder before capture artifacts are written. */
  admitFolder?: (folder: string) => void;

  /** Storage used for capture artifacts. */
  storage?: IAutoMovieCaptureStorage;

  /** The subject owner's own section of the record, or absent. */
  section?: Readonly<Record<string, unknown>>;

  /**
   * Journal drawn stills. With `reuse`, reuse verified stills from the same
   * interrupted capture.
   */
  resume?: IAutoMovieRunCaptureProps.IResume;
}
