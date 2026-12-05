import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The arm's frame of a shoulder and a wrist: the line between them, the
 * world's down square to it (the posture's forward where the line is upright)
 * and the direction across both.
 */
export interface IArmFrame {
  shoulder: IAutoMovieVector3;
  along: IAutoMovieVector3;
  down: IAutoMovieVector3;
  across: IAutoMovieVector3;
}
