import type { IAutoMovieRenderSpec } from "../../cinematics/IAutoMovieRenderSpec";
import type { IAutoMovieProductionReader } from "../../film";
import type { IAutoMovieSequenceRenderAdapters } from "./IAutoMovieSequenceRenderAdapters";

/** Host-supplied request for building a sequence manifest and rendering it. */
export interface IAutoMovieSequenceRenderAndSeeRequest {
  /** Retained edit shared with planning and its delivered cut. */
  readonly production: IAutoMovieProductionReader;

  /** Render parameters whose target must equal `production.sequenceId`. */
  spec: IAutoMovieRenderSpec;

  /** Directory where captured frames are written. */
  frameDir: string;

  /** Requested encoded video path. */
  outputPath: string;

  /** Capture and encode adapters owned by the host. */
  adapters: IAutoMovieSequenceRenderAdapters;
}

/** The request of one shot without an edit. */
export namespace IAutoMovieSequenceRenderAndSeeRequest {
  /** One shot of a stated length, rendered as a sequence with one entry. */
  export interface IClip extends Omit<
    IAutoMovieSequenceRenderAndSeeRequest,
    "production"
  > {
    /**
     * Length of the shot in seconds.
     *
     * @exclusiveMinimum 0
     */
    durationSeconds: number;
  }
}
