import type { AutoMovieRenderCapture } from "@automovie/render";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { AutoMovieHostCaptureBackend } from "../../capture/AutoMovieHostCaptureBackend";

/** Parsed capture arguments before choosing a read operation or capture source. */
export interface ICaptureCommandOptions {
  /** Subject module path; null for a video file and in the read modes. */
  module: string | null;

  /** Video file path; null for a drawn subject and in the read modes. */
  file: string | null;

  /** Path of the drawn subject's props JSON file, or null for none. */
  props: string | null;

  /** Root folder, or null for the default; null in the read modes. */
  out: string | null;

  /** The graphics backend Chromium draws a drawn subject with. */
  backend: AutoMovieHostCaptureBackend;

  /** Milliseconds per readiness, subject or draw operation of a drawn subject. */
  timeout: number;

  /** Beauty samples per side of a pixel, a whole number; two when absent. */
  supersample?: number;

  /** The role and root path a drawn capture seals for comparison, or null. */
  worldRoot: AutoMovieHostCapture.IWorldRootQuery | null;

  /** Reuse the proven stills of an interrupted drawn capture. */
  resume: boolean;

  /** Read recorded native stills instead of capturing when supplied. */
  retained: Omit<
    AutoMovieHostCapture.IReadRetainedFramesProps,
    "root" | "render"
  > | null;

  /** The most retained frames to print, or null for the whole range. */
  limit: number | null;

  /** A native review cadence to plan and print instead of capturing, or null. */
  review: AutoMovieRenderCapture.INativeReviewFramePlanProps | null;

  /**
   * The remaining options, keyed by the capture request grammar; in the read
   * modes, at most the lookup's `subject`.
   */
  request: Map<string, string>;
}
