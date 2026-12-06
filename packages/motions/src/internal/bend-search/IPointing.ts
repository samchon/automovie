import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/**
 * Where the forearm's axis turns to, as sinusoids of the swivel: along the
 * hand's flexion and abduction axes and along itself.
 */
export interface IPointing {
  /**
   * Along the flexion axis.
   */
  flexion: IAutoMovieSwivelArcs.ISinusoid;

  /**
   * Along the abduction axis.
   */
  abduction: IAutoMovieSwivelArcs.ISinusoid;

  /**
   * Along the forearm's own axis.
   */
  cosine: IAutoMovieSwivelArcs.ISinusoid;
}
