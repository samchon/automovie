import type { IAutoMovieRenderDrawActivity } from "@automovie/render";

/** Input for opening a draw session through the CLI capture host. */
export interface IAutoMovieHostCaptureSessionInput {
  /** Name of the subject, or null for the page's only subject. */
  subject: string | null;

  /** Data the subject module reads, as JSON, or null. */
  props: unknown;

  /** Receive requests and acknowledged completions for host-visible operations. */
  observe?: (activity: IAutoMovieRenderDrawActivity) => void;

  /** Monotonic millisecond clock used for progress timing; defaults to `performance.now`. */
  now?: () => number;
}
