import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieCameraIntent } from "./IAutoMovieCameraIntent";

/**
 * Data contracts of `AutoMovieCoreCamera.resolveAutoMovieLensAt`, which reads
 * a shot's lens intent at one second as the stop and focused depth a directly
 * rendered frame draws.
 */
export namespace IAutoMovieResolveLensAt {
  /** The shot's lens intent and where its camera stands at the second. */
  export interface IProps {
    /** The shot's `cameraIntent`, in any order. */
    intents: readonly IAutoMovieCameraIntent[];

    /** Shot-local time, on the clock of the intents' `start` and marks. */
    time: number;

    /** The camera's world position at that second, in metres. */
    position: IAutoMovieVector3;

    /**
     * The camera's world forward axis at that second, its local -Z; any
     * non-zero length.
     */
    forward: IAutoMovieVector3;
  }
}
