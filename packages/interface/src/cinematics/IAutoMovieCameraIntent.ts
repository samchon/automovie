import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieCameraFocusPull } from "./IAutoMovieCameraFocusPull";

/**
 * What the lens is asked to do from one moment of a shot on, until the next
 * intent starts.
 *
 * Where the camera stands and what it holds in the picture is the camera's own
 * path, so a reader takes these marks independently of it. The scene camera's
 * `fovY` remains the geometric field of view.
 */
export interface IAutoMovieCameraIntent {
  /** Shot-local second from which this intent acts, within the shot. */
  start: number;

  /**
   * World focus point in metres at the pull's first mark if present, otherwise
   * at `start`. `null` names no point to focus on.
   */
  focus: IAutoMovieVector3 | null;

  /** Second focus mark and the timing of both marks, when authored. */
  focusPull?: IAutoMovieCameraFocusPull;

  /**
   * Positive lens intent in millimetres, full-frame equivalent, or `null` when
   * none is asked for.
   *
   * @exclusiveMinimum 0
   */
  focalLength: number | null;

  /**
   * The lens stop, finite and `> 0`, absent for a picture that is
   * sharp at every depth. `AutoMovieFilmResponse.resolveAutoMovieFilmLens` reads it with
   * `focus` and `focusPull`.
   */
  fNumber?: number;
}
