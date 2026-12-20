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
