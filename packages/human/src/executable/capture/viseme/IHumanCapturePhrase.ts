import type { IAutoMovieExpression } from "@automovie/interface";

/** Frame clock and mouths of the diagnostic line. */
export interface IHumanCapturePhrase {
  fps: number;
  frames: number;
  at(frame: number): IAutoMovieExpression;
}
