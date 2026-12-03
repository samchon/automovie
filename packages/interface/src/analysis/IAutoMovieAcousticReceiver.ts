import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * One place the room is listened from.
 *
 * Yields one `room.soundPressureLevel` sample with the receiver's id. A
 * receiver within 1e-12 m of any source is refused; a study allows at most
 * `AutoMovieEngineAnalysisMaxSamples` receivers.
 */
export interface IAutoMovieAcousticReceiver {
  /** Stable receiver identity, unique among receivers and reused as sample id. */
  id: string;

  /** World position in metres; every axis finite. */
  position: IAutoMovieVector3;
}
