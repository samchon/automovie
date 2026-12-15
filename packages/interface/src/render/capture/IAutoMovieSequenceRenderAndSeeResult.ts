import type { IAutoMovieRenderSpec } from "../../cinematics/IAutoMovieRenderSpec";
import type { IAutoMovieSequenceRenderResult } from "./IAutoMovieSequenceRenderResult";

/** JSON-friendly sequence render artifact. */
export interface IAutoMovieSequenceRenderAndSeeResult extends IAutoMovieSequenceRenderResult {
  /** Render spec snapshot used for the sequence render. */
  spec: IAutoMovieRenderSpec;

  /** Sequence identity and authored fps snapshot. */
  sequence: IAutoMovieSequenceRenderAndSeeResult.ISequenceClock;
}

/** Sequence clock of a render-and-see result. */
export namespace IAutoMovieSequenceRenderAndSeeResult {
  /** The rendered sequence's identity and authored frame rate. */
  export interface ISequenceClock {
    /** Rendered sequence identity. */
    id: string;
    /** Authored editorial frames per second, independent of the render override. */
    fps: number;
  }
}
